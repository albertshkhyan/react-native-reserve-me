
```
src
├─ ReactotronConfig.ts
├─ app
│  ├─ api
│  │  └─ helpers
│  │     ├─ baseQueryWithReAuth.ts
│  │     └─ buildBaseQuery.ts
│  ├─ navigation
│  │  ├─ AppNavigator.tsx
│  │  ├─ screens
│  │  │  ├─ DetailsScreen.tsx
│  │  │  ├─ FloorPlanScreen.tsx
│  │  │  └─ HomeScreen.tsx
│  │  └─ tabs
│  ├─ store
│  │  ├─ rootReducer.ts
│  │  └─ store.ts
│  ├─ theme
│  └─ types
│     ├─ error.ts
│     ├─ floorPlan.ts
│     ├─ location.ts
│     ├─ navigation.ts
│     └─ reservation.ts
├─ assets
│  ├─ fonts
│  ├─ icons
│  └─ images
├─ components
│  ├─ Button
│  ├─ FloorPlan
│  │  ├─ Chair.tsx
│  │  ├─ DraggableComponent.tsx
│  │  ├─ FloorPlanEditor.tsx
│  │  ├─ Table.tsx
│  │  └─ Wall.tsx
│  ├─ Input
│  └─ modals
│     ├─ Booking
│     │  └─ index.tsx
│     └─ ConfirmationModal
├─ constants
│  ├─ errorMessage.ts
│  └─ requestError.ts
├─ features
│  ├─ Auth
│  │  ├─ authApi.ts
│  │  ├─ authSlice.ts
│  │  ├─ authThunks.ts
│  │  ├─ components
│  │  ├─ index.ts
│  │  ├─ screens
│  │  └─ types
│  │     └─ index.ts
│  ├─ FloorPlanManager
│  │  ├─ api.ts
│  │  ├─ components
│  │  │  └─ Editor.tsx
│  │  ├─ slice.ts
│  │  └─ types
│  │     └─ index.tsx
│  └─ Profile
│     ├─ profileApi.ts
│     └─ types
│        └─ index.ts
├─ types
│  └─ env.d.ts
└─ utils
   └─ floorPlan.utils.ts

```