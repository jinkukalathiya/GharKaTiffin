import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type UserRole = 'user' | 'provider' | 'admin';

export interface AddressItem {
    _id: string;
    label: 'Home' | 'Office' | 'PG/Hostel' | 'Other';
    recipientName: string;
    phone: string;
    line1: string;
    landmark?: string;
    city: string;
    pinCode: string;
    isDefault: boolean;
}

export interface AuthUser {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    addresses: AddressItem[];
    walletBalance: number;
    containersHeld?: number;
}

interface AuthState {
    user: AuthUser | null;
    accessToken: string | null;
    isInitialized: boolean;
}

const initialState: AuthState = {
    user: null,
    accessToken: null,
    isInitialized: false,
};

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        setCredentials: (
            state,
            action: PayloadAction<{ user: AuthUser; accessToken: string }>
        ) => {
            state.user = action.payload.user;
            state.accessToken = action.payload.accessToken;
            state.isInitialized = true;
        },
        updateAddresses: (state, action: PayloadAction<AddressItem[]>) => {
            if (state.user) {
                state.user.addresses = action.payload;
            }
        },
        clearCredentials: (state) => {
            state.user = null;
            state.accessToken = null;
            state.isInitialized = true;
        },
    },
});

export const { setCredentials, updateAddresses, clearCredentials } = authSlice.actions;
export default authSlice.reducer;