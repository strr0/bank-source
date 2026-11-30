import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import './styles/main.css'

const router = createRouter({
  history: createWebHistory(import.meta.env.VITE_APP_CONTEXT_PATH),
  routes: [
    { path: '/', name: 'home', component: () => import('./pages/HomePage.vue') },
    { path: '/archives/', name: 'archives', component: () => import('./pages/ArchivesPage.vue'), meta: { title: '归档' } },
    { path: '/categories/', name: 'categories', component: () => import('./pages/TaxonomyPage.vue'), props: { type: 'categories' }, meta: { title: '分类' } },
    { path: '/categories/:slug/', name: 'category', component: () => import('./pages/TaxonomyPage.vue'), props: { type: 'categories' }, meta: { title: '分类' } },
    { path: '/tags/', name: 'tags', component: () => import('./pages/TaxonomyPage.vue'), props: { type: 'tags' }, meta: { title: '标签' } },
    { path: '/tags/:slug/', name: 'tag', component: () => import('./pages/TaxonomyPage.vue'), props: { type: 'tags' }, meta: { title: '标签' } },
    { path: '/search/', name: 'search', component: () => import('./pages/SearchPage.vue'), meta: { title: '搜索' } },
    { path: '/about/', name: 'about', component: () => import('./pages/AboutPage.vue'), meta: { title: '关于' } },
    { path: '/posts/:categorySlug/:slug/', name: 'article', component: () => import('./pages/ArticlePage.vue') },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('./pages/NotFoundPage.vue'), meta: { title: '页面不存在' } },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

createApp(App).use(router).mount('#app')
