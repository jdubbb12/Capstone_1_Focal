<script setup lang="ts">

// TODO:
// Add backend algorithm to selectively show artwork rather than just artwork with IDs 1-8
// Update favoriting function to work
// Update filter options ( painting, crafts, 3d animation, video ) to work, requires backend to include artwork_interests first
// Update URL routing on clicking images to not go to generic 2d annotation page

// necessary vue functions imported
import { ref, onMounted, onBeforeUnmount } from 'vue'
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
  artwork_interests: string
  imageURL: string
}

// saves artwork items retrieved from database in an array, ref() is used to interface with vue elements so it can change on the fly without refreshing the page
const artworkItems = ref<Artwork[]>([])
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
    <div class="d-flex flex-row align-items-center flex-wrap" style="padding-top: 0px; padding-right: 16px; padding-bottom: 10px; padding-left: 16px;">
      <button class="btn" style="background: #465344; border-radius: 8px; font-size: 14px; padding-top: 5px; padding-bottom: 5px; padding-right: 15px; padding-left: 15px; border-top-width: 0px; color: var(--bs-light);" type="button">
        All
      </button>
      <button class="btn" style="background: transparent; border-radius: 8px; font-size: 14px; padding-top: 5px; padding-bottom: 5px; padding-right: 15px; padding-left: 15px; border-top-width: 0px; color: var(--bs-dark); margin-left: 10px;" type="button">
        Painting
      </button>
      <button class="btn" style="background: transparent; border-radius: 8px; font-size: 14px; padding-top: 5px; padding-bottom: 5px; padding-right: 15px; padding-left: 15px; border-top-width: 0px; color: var(--bs-dark); margin-left: 10px;" type="button">
        Crafts
      </button>
      <button class="btn" style="background: transparent; border-radius: 8px; font-size: 14px; padding-top: 5px; padding-bottom: 5px; padding-right: 15px; padding-left: 15px; border-top-width: 0px; color: var(--bs-dark); margin-left: 10px;" type="button">
        3D Animation
      </button>
      <button class="btn" style="background: transparent; border-radius: 8px; font-size: 14px; padding-top: 5px; padding-bottom: 5px; padding-right: 15px; padding-left: 15px; border-top-width: 0px; color: var(--bs-dark); margin-left: 10px;" type="button">
        Video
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
    <div v-else-if="artworkItems.length === 0" class="col-12 text-center">
      <p>No artwork is currently available.</p>
    </div>

    <!-- loads artwork cards -->
    <div
      v-else
      v-for="artwork in artworkItems"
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
        <!-- Artwork title and favorite button -->
          <div
            class="d-flex justify-content-between align-items-center px-2 py-1"
            style="background: #465344; color: var(--bs-light); margin-top: 8px; border-top-left-radius: 8px; border-top-right-radius: 8px;"
          >
            <span>{{ artwork.artwork_title }}</span>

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
          <!-- Artwork image -->
          <RouterLink :to="{ name: 'TwoDView' }" class="d-block">
            <img
                v-if="artwork.imageURL"
                :src="artwork.imageURL"
                :alt="artwork.artwork_title"
                height="177"
                style="width: 100%; object-fit: contain;"
              />
              <div v-else class="text-center py-4">
                Image unavailable
              </div>
          </RouterLink>

          <!-- Artwork description -->
          <p
            v-if="artwork.artwork_description"
            class="small px-2 pt-2 mb-0"
          >
            {{ artwork.artwork_description }}
          </p>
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

</style>
