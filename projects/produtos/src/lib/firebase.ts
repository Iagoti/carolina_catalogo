import { getApp, getApps, initializeApp } from 'firebase/app';
import { FIREBASE_CONFIG } from 'shared';

export const firebaseApp = () => (getApps().length ? getApp() : initializeApp(FIREBASE_CONFIG));
