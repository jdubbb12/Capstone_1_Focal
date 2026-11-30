<script setup lang="ts">

// TODO:
// Add backend algorithm to selectively show artwork rather than just artwork with IDs 1-8
// Update favoriting function to work
// Update filter options ( painting, crafts, 3d animation, video ) to work, requires backend to include artwork_interests first
// Update URL routing on clicking images to not go to generic 2d annotation page

// necessary vue functions imported
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import {useAuthStore} from '../stores/auth-str'
const authStore = useAuthStore()

// imports api to talk to backend
import api from '../services/focal-api'

// define artwork object
interface Artwork {
  artwork_id: number
  artwork_title: string
  artwork_description: string
  // not implemented yet, need to update api calls on backend
  artwork_interests: string[]
  imageURL: string
}

// saves artwork items retrieved from database in an array, ref() is used to interface with vue elements so it can change on the fly without refreshing the page
const artworkItems = ref<Artwork[]>([])

// saves the selected category for filtering artwork
const selectedCategory = ref('All')

const categories = [
  'All',
  'Digital Art',
  'Painting',
  'Drawing',
  'Crafts',
  '3D Animation',
  'Video'
]

// computed property to filter artwork based on selected category
const filteredArtwork = computed(() => {
  if (selectedCategory.value === 'All') {
    return artworkItems.value
  }

  return artworkItems.value.filter(artwork =>
    artwork.artwork_interests?.includes(selectedCategory.value)
  )
})

// TODO: Add favorite saving function
const favorites = ref<Record<number, boolean>>({})
const isloading = ref(false)
const errorMessage = ref('')

// stores temp object urls
const objectURLS: string[] = []

async function loadArtwork() {
  // updates loading value whenever page data is changed
  isloading.value = true
  errorMessage.value = ''

  try {
    // Temporary feed IDs until the feed algorithm is implemented.
    const ids = [1, 2, 3, 4, 5, 6, 7, 8]

    // sends api request for artwork by id, promise.allsettled makes sure that it attempts on each object rather than stopping if one fails
    const results = await Promise.allSettled(
      ids.map(id => api.get(`/dist/artworks/${id}`))
    )

    // extracts artwork objects from the api into artwork objects usable by the browser
    const loadedArtwork: Artwork[] = results.flatMap(result => {
      if (result.status !== 'fulfilled') return []

      const artwork = result.value.data.artwork
      return artwork ? [artwork] : []
    })

    // fetches images individually, printing an error if failing
    await Promise.all(
      loadedArtwork.map(async artwork => {
        try {
          const response = await api.get(
            `/dist/artworks/${artwork.artwork_id}/img`,
            { responseType: 'blob' }
          )

          // changes image data into a url the browser can use
          const url = URL.createObjectURL(response.data)
          // saves image url
          objectURLS.push(url)
          artwork.imageURL = url
        } catch (error) {
          console.error(
            `Image failed to load, ${artwork.artwork_id}`,
            error
          )
        }
      })
    )

    artworkItems.value = loadedArtwork

    if (loadedArtwork.length === 0) {
      errorMessage.value = 'No artwork could be loaded.'
    }
  } catch (error) {
    console.error('Failed to load the inspiration feed', error)
    errorMessage.value = 'There was a problem loading the feed.'
  } finally {
    isloading.value = false
  }
}
// calls the api to load the artwork
onMounted(loadArtwork)

// deletes temporary objecturls when user leaves the page
onBeforeUnmount(() => {
  objectURLS.forEach(url => URL.revokeObjectURL(url))
})
</script>

<template>
  <div class="inspiration-feed-page">
    <!-- Focal navbar -->
    <nav class="focal-nav d-flex flex-row justify-content-start align-items-center gap-3 px-4">
      <RouterLink :to="{ name: 'InspirationFeed' }" aria-label="FOCAL Home">
        <img src="/assets/img/Focal%20Logo.png" width="96" height="72" alt="FOCAL logo" />
      </RouterLink>

      <div class="input-group rounded-pill flex-grow-1 search-group">
        <input class="form-control rounded-pill" type="search" placeholder="Search..." aria-label="Search" />
        <button class="btn rounded-circle search-button" type="button" aria-label="Search">
          <i class="fas fa-search" aria-hidden="true"></i>
        </button>
      </div>
      <!-- I reused the navbar components from the editprofile page, and for some reason the upload button didn't work, so i rewrote it here-->
      <RouterLink :to="{ name: 'Upload' }" class="btn btn-primary text-decoration-none"style="background: #465344; border-width: 0px;">Upload</RouterLink>
      <RouterLink :to="{ name: 'InspirationFeed' }" class="text-decoration-none nav-link-text">Feed</RouterLink>
      <RouterLink :to="{ name: 'CreatorProfile' }" class="text-decoration-none nav-link-text">Profile</RouterLink>

      <div class="dropdown">
        <button class="btn dropdown-toggle text-nowrap d-inline-flex align-items-center gap-2 nav-link-text" type="button" data-bs-toggle="dropdown" aria-expanded="false">
          <i class="far fa-user" aria-hidden="true"></i>
          @{{ authStore.username }}
        </button>
        <ul class="dropdown-menu dropdown-menu-end">
          <li><RouterLink class="dropdown-item" :to="{ name: 'EditProfile' }">Edit Profile</RouterLink></li>
          <li><RouterLink class="dropdown-item" :to="{ name: 'BoardManagement' }">Saved Boards</RouterLink></li>
          <li><hr class="dropdown-divider" /></li>
          <li><button class="dropdown-item" type="button" @click="authStore.logout()">Log Out</button></li>
        </ul>
      </div>
    </nav>

    <!-- Page title -->
    <h1 style="text-align: center; font-family: Adamina, serif; padding-top: 8px; padding-bottom: 5px; margin-bottom: 4px; font-size: 50px; margin-top: 16px;">
      Discover Inspiration
    </h1>

    <!-- Category filters -->
    <div class="d-flex flex-row align-items-center flex-wrap gap-2 px-3 pb-3">
      <button
        v-for="category in categories"
        :key="category"
        type="button"
        class="btn feed-filter"
        :class="{ active: selectedCategory === category }"
        :aria-pressed="selectedCategory === category"
        @click="selectedCategory = category"
      >
        {{ category }}
      </button>
    </div>

    <!-- Artwork grid -->
    <div class="container-fluid px-3 py-4">
      <div
        class="row gx-3 gy-4 row-cols-1 row-cols-md-2 row-cols-lg-4"
        style="margin-bottom: 0px; padding-top: 0px; margin-top: -36px;"
      >
        <!-- Loading message -->
        <div v-if="isloading" class="col-12 text-center">
          <p>Loading artwork...</p>
        </div>

        <!-- Error message -->
        <div v-else-if="errorMessage" class="col-12 text-center">
          <p>{{ errorMessage }}</p>
        </div>

        <!-- if no artwork is returned for a card, display no artwork -->
        <div v-else-if="filteredArtwork.length === 0" class="col-12 text-center">
          <p>No artwork for this interest.</p>
        </div>

        <!-- loads artwork cards -->
        <div
          v-else
          v-for="artwork in filteredArtwork"
          :key="artwork.artwork_id"
          class="col"
        >
          <div
            class="card rounded-0 h-100"
            style="border: 0; background: transparent;"
          >
            <div
              class="card-body"
              style="background: #F5F3EB; border-radius: 24px; overflow: hidden; max-width: 400px;"
            >

            <!-- Artwork title -->
            <h5 class="artwork-title">
              {{ artwork.artwork_title }}
            </h5>

            <!-- Artwork image -->
            <RouterLink :to="{ name: 'TwoDView', params: { id: artwork.artwork_id } }" class="d-block">
              <img
                v-if="artwork.imageURL"
                :src="artwork.imageURL"
                :alt="artwork.artwork_title"
                class="artwork-image"
              />
              <div v-else class="image-placeholder">
                Image unavailable
              </div>
            </RouterLink>

            <!-- Green bar and favorites star -->
            <div class="artwork-actions">              
              <div class="artwork-tags">
                  <span
                      v-for="tag in artwork.artwork_interests || []"
                      :key="tag"
                      class="artwork-tag"
                  >
                      {{ tag }}
                  </span>
              </div>

              <button
                type="button"
                class="btn p-0 border-0"
                @click="favorites[artwork.artwork_id] = !favorites[artwork.artwork_id]"
                :aria-pressed="!!favorites[artwork.artwork_id]"
                :aria-label="favorites[artwork.artwork_id] ? 'Remove from favorites' : 'Add to favorites'"
                style="background: transparent; color: white;"
              >
                <i
                  :class="favorites[artwork.artwork_id] ? 'fas fa-star' : 'far fa-star'"
                  aria-hidden="true"
                ></i>
              </button>
            </div>

            <!-- Artwork description -->
            <div class="artwork-description">
              {{ artwork.artwork_description || 'No description provided.' }}
            </div>
          </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Adamina&display=swap');
.inspiration-feed-page {
  min-height: 100vh;
  background: #a6b793;
}

.focal-nav {
  background: #f5f3eb;
  min-height: 72px;
}

.search-group { min-width: 160px; }
.search-group input { border: 4px solid #a6b793; max-width: 700px; }
.search-button { background: #a6b793; color: #fff; border: 0; }

.upload-button {
  background: #465344;
  color: white;
  border: 0;
}

.upload-button:hover {
  background: #354335;
  color: white;
}

.nav-link-text { color: var(--bs-secondary); }
.dropdown > .btn { border: none; }

@media (max-width: 767px) {
  .focal-nav {
    flex-wrap: wrap;
    padding-block: 10px;
  }
}

.artwork-title {
  text-align: center;
  font-weight: bold;
  color: #303830;
  margin: 8px 0 14px;
  font-size: 18px;
}

.artwork-image {
  display: block;
  width: 100%;
  height: 200px;
  object-fit: cover;
  border-radius: 16px;
}

.artwork-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  background: #465344;
  color: white;
  padding: 8px 12px;
  margin-top: 10px;
  border-radius: 12px !important;
  overflow: hidden;
}

.artwork-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.artwork-tag {
  background: #f5f3eb;
  color: #465344;
  padding: 3px 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: bold;
}

.artwork-description {
  background: #465344;
  color: white;
  padding: 12px;
  margin-top: 8px;
  border-radius: 12px !important;
  overflow: hidden;
  font-size: 14px;
  min-height: 55px;
  text-align: center;
}

.image-placeholder {
  height: 200px;
  display: flex;
  justify-content: center;
  align-items: center;
  color: #465344;
}

.artwork-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #465344;
  color: white;
  padding: 6px 12px;
  margin-top: 10px;
  border-radius: 8px 8px 0 0;
}

.artwork-description {
  display: flex;
  justify-content: center;
  align-items: center;
  background: #465344;
  color: white;
  padding: 10px 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 0 0 8px 8px;
  font-size: 14px;
  min-height: 55px;
}

.feed-filter {
  background: transparent;
  color: #303830;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  padding: 6px 16px;
}

.feed-filter.active {
  background: #465344;
  color: white;
}

.feed-filter:hover {
  background: #465344;
  color: white;
}


</style>
