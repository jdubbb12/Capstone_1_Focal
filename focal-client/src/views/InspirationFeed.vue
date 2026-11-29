<script setup lang="ts">

// TODO:
// Add backend algorithm to selectively show artwork rather than just artwork with IDs 1-8
// Update favoriting function to work
// Update filter options ( painting, crafts, 3d animation, video ) to work, requires backend to include artwork_interests first
// Update URL routing on clicking images to not go to generic 2d annotation page

// necessary vue functions imported
import { ref, onMounted, onBeforeUnmount } from 'vue'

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
    <!-- Navigation bar -->
    <div class="d-flex flex-row justify-content-start align-items-center gap-3 px-4" style="background: #F5F3EB;">
      <RouterLink to="/feed" aria-label="FOCAL Home">
        <img height="72" src="/assets/img/Focal%20Logo.png" width="96" />
      </RouterLink>

      <div class="input-group rounded-pill flex-grow-1" style="border-width: 0px; border-color: var(--bs-secondary);">
        <input
          class="rounded-pill form-control"
          placeholder="Search..."
          style="border-width: 4px; border-color: #a6b793; max-width: 700px;"
          type="text"
        />
        <button class="btn btn-primary rounded-circle" style="background: #a6b793; border-width: 0px;" type="button">
          <i class="fas fa-search"></i>
        </button>
      </div>

      <!--Navigate to upload page-->
      <RouterLink :to="{ name: 'Upload' }" class="btn btn-primary text-decoration-none"style="background: #465344; border-width: 0px;">
        Upload
      </RouterLink>
      <RouterLink :to="{ name: 'InspirationFeed' }" class="text-decoration-none" style="color: var(--bs-secondary);">
        Feed
      </RouterLink>
      <RouterLink :to="{ name: 'CreatorProfile' }" class="text-decoration-none" style="color: var(--bs-secondary);">
        Profile
      </RouterLink>

      <div class="dropdown">
        <button
          class="btn dropdown-toggle text-nowrap d-inline-flex align-items-center gap-2"
          type="button"
          data-bs-toggle="dropdown"
          aria-expanded="false"
          style="color: var(--bs-secondary); border: none;"
        >
          <i class="far fa-user"></i>
          @username
        </button>

        <ul class="dropdown-menu dropdown-menu-end">
          <li>
            <RouterLink
              class="dropdown-item"
              :to="{ name: 'EditProfile' }"
            >
              Edit Profile
            </RouterLink>
          </li>

          <li>
            <RouterLink
              class="dropdown-item"
              :to="{ name: 'BoardManagement' }"
            >
              Saved Boards
            </RouterLink>
          </li>

          <li>
            <hr class="dropdown-divider" />
          </li>

          <li>
            <button class="dropdown-item" type="button">
              Log Out
            </button>
          </li>
        </ul>
      </div>
    </div>

    <!-- page title -->
    <h1 style="text-align: center; font-family: Adamina, serif; padding-top: 8px; padding-bottom: 5px; margin-bottom: 4px; font-size: 50px; margin-top: 16px;">
      Discover Inspiration
    </h1>

    <!-- category filters -->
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

    <!-- artwork grid -->
<div class="container-fluid px-3 py-4">
  <div
    class="row gx-3 gy-4 row-cols-1 row-cols-md-2 row-cols-lg-4"
    style="margin-bottom: 0px; padding-top: 0px; margin-top: -36px;"
  >
    <!-- loading message -->
    <div v-if="isloading" class="col-12 text-center">
      <p>Loading artwork...</p>
    </div>

    <!-- error message -->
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
        <!-- title of artwork and favorite button -->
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
          <!-- artwork image -->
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

          <!-- artwork description -->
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
</style>

}
</style>
