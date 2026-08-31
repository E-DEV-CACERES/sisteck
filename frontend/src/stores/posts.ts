import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { Post, PostType, GeneratePostResponse, Platform } from '@/types';
import { postsApi } from '@/services/api';

export const usePostsStore = defineStore('posts', () => {
  const posts = ref<Post[]>([]);
  const loading = ref(false);
  const imageLoading = ref(false);
  const error = ref<string | null>(null);
  const imageError = ref<string | null>(null);
  const publishError = ref<string | null>(null);
  const publishingId = ref<string | null>(null);
  const generated = ref<GeneratePostResponse | null>(null);

  async function fetchPosts() {
    loading.value = true;
    error.value = null;
    try {
      posts.value = await postsApi.getAll();
    } catch (e) {
      error.value = 'Error al cargar posts';
    } finally {
      loading.value = false;
    }
  }

  async function generateContent(type: PostType, topic: string, tone?: string) {
    loading.value = true;
    error.value = null;
    try {
      generated.value = await postsApi.generate({ type, topic, tone });
      return generated.value;
    } catch {
      error.value = 'Error al generar contenido';
      throw new Error(error.value);
    } finally {
      loading.value = false;
    }
  }

  async function generateImage(type: PostType, topic: string, content?: string) {
    imageLoading.value = true;
    imageError.value = null;
    try {
      return await postsApi.generateImage({ type, topic, content });
    } catch {
      imageError.value = 'Error al generar imagen';
      throw new Error(imageError.value);
    } finally {
      imageLoading.value = false;
    }
  }

  async function savePost(data: Partial<Post>) {
    loading.value = true;
    try {
      const post = await postsApi.create(data);
      posts.value.unshift(post);
      return post;
    } finally {
      loading.value = false;
    }
  }

  async function schedulePost(postId: string, scheduledAt: string, platform: string) {
    loading.value = true;
    try {
      const scheduled = await postsApi.schedule({ postId, scheduledAt, platform });
      await fetchPosts();
      return scheduled;
    } finally {
      loading.value = false;
    }
  }

  async function publishPost(postId: string, platform: Platform) {
    publishingId.value = postId;
    publishError.value = null;
    try {
      const result = await postsApi.publish(postId, platform);
      const index = posts.value.findIndex((p) => p.id === postId);
      if (index >= 0) {
        posts.value[index] = result.post;
      } else {
        await fetchPosts();
      }
      return result;
    } catch (e: unknown) {
      const err = e as { response?: { data?: { error?: string } } };
      publishError.value = err.response?.data?.error ?? 'Error al publicar en Meta';
      throw new Error(publishError.value);
    } finally {
      publishingId.value = null;
    }
  }

  async function deletePost(id: string) {
    await postsApi.delete(id);
    posts.value = posts.value.filter((p) => p.id !== id);
  }

  return {
    posts,
    loading,
    imageLoading,
    error,
    imageError,
    publishError,
    publishingId,
    generated,
    fetchPosts,
    generateContent,
    generateImage,
    savePost,
    schedulePost,
    publishPost,
    deletePost,
  };
});
