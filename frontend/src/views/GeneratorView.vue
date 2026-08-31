<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import Select from 'primevue/select';
import Textarea from 'primevue/textarea';
import Checkbox from 'primevue/checkbox';
import Message from 'primevue/message';
import Chip from 'primevue/chip';
import Divider from 'primevue/divider';
import { usePostsStore } from '@/stores/posts';
import { useBrandStore } from '@/stores/brand';
import { templatesApi } from '@/services/api';
import BaseCard from '@/components/ui/BaseCard.vue';
import BaseButton from '@/components/ui/BaseButton.vue';
import PostPreview from '@/components/posts/PostPreview.vue';
import { POST_TYPE_LABELS, type PostType, type Template } from '@/types';

const route = useRoute();
const postsStore = usePostsStore();
const brandStore = useBrandStore();

const selectedType = ref<PostType>('tip');
const topic = ref('');
const includeImage = ref(true);
const editedContent = ref('');
const editedHashtags = ref<string[]>([]);
const editedImageUrl = ref('');
const imageIsMock = ref(false);
const suggestedTime = ref('');
const cta = ref('');
const showPreview = ref(false);
const savedMessage = ref('');
const geminiWarning = ref('');
const loadedTemplate = ref<Template | null>(null);

const postTypeOptions = computed(() =>
  (Object.entries(POST_TYPE_LABELS) as [PostType, string][]).map(([value, label]) => ({ value, label })),
);

function resetPreview() {
  showPreview.value = false;
  editedContent.value = '';
  editedHashtags.value = [];
  editedImageUrl.value = '';
  imageIsMock.value = false;
  suggestedTime.value = '';
  cta.value = '';
  geminiWarning.value = '';
  postsStore.error = null;
  postsStore.imageError = null;
}

async function loadTemplateFromQuery() {
  const templateId = route.query.template;
  if (typeof templateId !== 'string' || !templateId) {
    loadedTemplate.value = null;
    return;
  }

  try {
    const tpl = await templatesApi.getById(templateId);
    loadedTemplate.value = tpl;
    selectedType.value = tpl.type;
    topic.value = tpl.description;
    resetPreview();
  } catch {
    loadedTemplate.value = null;
  }
}

onMounted(() => {
  brandStore.fetchBrand();
  loadTemplateFromQuery();
});

watch(() => route.query.template, loadTemplateFromQuery);

async function handleGenerate() {
  if (!topic.value.trim()) {
    postsStore.error = 'Escribe un tema antes de generar';
    return;
  }

  geminiWarning.value = '';
  postsStore.error = null;
  postsStore.imageError = null;

  const [textOutcome, imageOutcome] = await Promise.allSettled([
    postsStore.generateContent(selectedType.value, topic.value),
    includeImage.value
      ? postsStore.generateImage(selectedType.value, topic.value)
      : Promise.resolve(null),
  ]);

  if (textOutcome.status === 'fulfilled' && textOutcome.value) {
    editedContent.value = textOutcome.value.content;
    editedHashtags.value = [...textOutcome.value.hashtags];
    suggestedTime.value = textOutcome.value.suggestedTime;
    cta.value = textOutcome.value.cta;
    geminiWarning.value = textOutcome.value.warning ?? '';
    showPreview.value = true;
  } else if (textOutcome.status === 'rejected') {
    postsStore.error = postsStore.error ?? 'No se pudo generar el contenido';
  }

  if (imageOutcome.status === 'fulfilled' && imageOutcome.value) {
    editedImageUrl.value = imageOutcome.value.imageUrl;
    imageIsMock.value = imageOutcome.value.mock;
  } else if (includeImage.value) {
    editedImageUrl.value = '';
    imageIsMock.value = false;
  }
}

async function handleRegenerateImage() {
  if (!topic.value.trim()) return;
  try {
    const imageResult = await postsStore.generateImage(
      selectedType.value,
      topic.value,
      editedContent.value || undefined,
    );
    editedImageUrl.value = imageResult.imageUrl;
    imageIsMock.value = imageResult.mock;
    showPreview.value = true;
  } catch {
    // Errores manejados en el store
  }
}

async function handleSave() {
  await postsStore.savePost({
    type: selectedType.value,
    content: editedContent.value,
    hashtags: editedHashtags.value,
    imageUrl: editedImageUrl.value || undefined,
    status: 'draft',
  });
  savedMessage.value = '¡Post guardado como borrador!';
  setTimeout(() => { savedMessage.value = ''; }, 3000);
}

function addHashtag() {
  const tag = prompt('Ingresa el hashtag (con #):');
  if (tag && !editedHashtags.value.includes(tag)) {
    editedHashtags.value.push(tag.startsWith('#') ? tag : `#${tag}`);
  }
}

function removeHashtag(index: number) {
  editedHashtags.value.splice(index, 1);
}
</script>

<template>
  <div class="page-grid-2">
    <BaseCard title="Generador con IA" subtitle="Crea contenido para redes en segundos">
      <Message v-if="loadedTemplate" severity="info" :closable="false" class="w-full" style="margin-bottom: 1rem">
        Plantilla cargada: <strong>{{ loadedTemplate.name }}</strong> ({{ POST_TYPE_LABELS[loadedTemplate.type] }})
      </Message>

      <div v-if="loadedTemplate?.suggestedHashtags.length" class="field" style="margin-bottom: 1rem">
        <label>Hashtags sugeridos de la plantilla</label>
        <div class="hashtag-list">
          <Chip v-for="tag in loadedTemplate.suggestedHashtags" :key="tag" :label="tag" />
        </div>
      </div>

      <div class="field">
        <label for="post-type">Tipo de post</label>
        <Select
          id="post-type"
          v-model="selectedType"
          :options="postTypeOptions"
          option-label="label"
          option-value="value"
          class="w-full"
        />
      </div>

      <div class="field">
        <label for="topic">Tema o descripción</label>
        <Textarea
          id="topic"
          v-model="topic"
          rows="3"
          class="w-full"
          placeholder="Ej: ciberseguridad para PYMEs, migración a la nube..."
        />
      </div>

      <div class="field-row" style="margin-bottom: 1rem">
        <Checkbox v-model="includeImage" input-id="include-image" binary />
        <label for="include-image">Incluir imagen con IA</label>
      </div>

      <BaseButton icon="pi pi-bolt" :loading="postsStore.loading || postsStore.imageLoading" @click="handleGenerate">
        Generar con IA
      </BaseButton>

      <Message v-if="geminiWarning" severity="warn" :closable="false" class="w-full" style="margin-top: 1rem">{{ geminiWarning }}</Message>
      <Message v-if="postsStore.error" severity="error" :closable="false" class="w-full" style="margin-top: 1rem">{{ postsStore.error }}</Message>
      <Message v-if="postsStore.imageError" severity="error" :closable="false" class="w-full" style="margin-top: 1rem">{{ postsStore.imageError }}</Message>

      <template v-if="showPreview">
        <Divider />

        <div class="field">
          <label for="content">Contenido generado</label>
          <Textarea id="content" v-model="editedContent" rows="6" class="w-full" />
        </div>

        <div v-if="includeImage" class="field">
          <label>Imagen generada</label>
          <img v-if="editedImageUrl" :src="editedImageUrl" alt="Vista previa" class="image-preview" />
          <Message v-if="imageIsMock" severity="warn" :closable="false" class="w-full" style="margin-top: 0.5rem">
            Imagen de ejemplo. Activa facturación en Google AI Studio para Imagen 4.
          </Message>
          <BaseButton variant="secondary" :loading="postsStore.imageLoading" style="margin-top: 0.75rem" @click="handleRegenerateImage">
            Regenerar imagen
          </BaseButton>
        </div>

        <div class="field">
          <label>Hashtags</label>
          <div class="hashtag-list">
            <Chip
              v-for="(tag, i) in editedHashtags"
              :key="tag"
              :label="tag"
              removable
              @remove="removeHashtag(i)"
            />
          </div>
          <button type="button" class="link-button" @click="addHashtag">+ Agregar hashtag</button>
        </div>

        <div v-if="cta" class="info-box"><strong>CTA:</strong> {{ cta }}</div>
        <div v-if="suggestedTime" class="info-box" style="margin-top: 0.5rem"><strong>Mejor horario:</strong> {{ suggestedTime }}</div>

        <div class="field-row" style="margin-top: 1rem">
          <BaseButton icon="pi pi-save" @click="handleSave">Guardar borrador</BaseButton>
          <BaseButton variant="secondary" @click="showPreview = false">Cancelar</BaseButton>
        </div>

        <Message v-if="savedMessage" severity="success" :closable="false" class="w-full" style="margin-top: 1rem">{{ savedMessage }}</Message>
      </template>
    </BaseCard>

    <BaseCard title="Vista previa" subtitle="Así se verá en redes sociales">
      <div v-if="!showPreview" class="empty-state">
        <i class="pi pi-mobile" style="font-size: 2rem; opacity: 0.4" />
        <p>Genera contenido para ver la vista previa</p>
      </div>
      <PostPreview
        v-else
        :content="editedContent"
        :hashtags="editedHashtags"
        :image-url="editedImageUrl || undefined"
        :brand="brandStore.config"
      />
    </BaseCard>
  </div>
</template>
