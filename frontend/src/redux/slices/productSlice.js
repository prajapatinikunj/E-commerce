import { createSlice } from '@reduxjs/toolkit';

const productSlice = createSlice({
  name: 'product',
  initialState: {
    searchQuery: '',
    filters: {},
  },
  reducers: {
    setSearchQuery: (state, { payload }) => {
      state.searchQuery = payload;
    },
    setFilters: (state, { payload }) => {
      state.filters = payload;
    },
  },
});

export const { setSearchQuery, setFilters } = productSlice.actions;
export default productSlice.reducer;
