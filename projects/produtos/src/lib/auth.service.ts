import { Injectable, signal } from '@angular/core';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, User } from 'firebase/auth';
import { firebaseApp } from './firebase';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly auth = getAuth(firebaseApp());
  readonly usuario = signal<User | null>(null);
  readonly pronto = signal(false);

  constructor() {
    onAuthStateChanged(this.auth, (u) => {
      this.usuario.set(u);
      this.pronto.set(true);
    });
  }

  entrar = (email: string, senha: string) => signInWithEmailAndPassword(this.auth, email, senha);
  sair = () => signOut(this.auth);
}
