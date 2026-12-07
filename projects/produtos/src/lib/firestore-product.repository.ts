import { Injectable } from '@angular/core';
import {
  collection, doc, getDoc, getDocs, getFirestore, increment, query, where, writeBatch,
} from 'firebase/firestore';
import { firebaseApp } from './firebase';
import { CONFIG_PADRAO, LojaConfig, Product, ProductInput, ProdutoGestao } from './product.model';
import { ProductRepository } from './product.repository';

@Injectable()
export class FirestoreProductRepository extends ProductRepository {
  private readonly db = getFirestore(firebaseApp());
  private readonly col = collection(this.db, 'produtos');
  private readonly config = doc(this.db, 'config/loja');
  private readonly meta = doc(this.db, 'meta/catalogo');

  override async getVersion(): Promise<number> {
    const s = await getDoc(this.meta);
    return (s.data()?.['versao'] as number | undefined) ?? 0;
  }

  override async listActive(): Promise<Product[]> {
    const s = await getDocs(query(this.col, where('ativo', '==', true)));
    return s.docs.map((d) => ({ ...(d.data() as Omit<Product, 'id'>), id: d.id }));
  }

  override async listAll(): Promise<Product[]> {
    const s = await getDocs(this.col);
    return s.docs.map((d) => ({ ...(d.data() as Omit<Product, 'id'>), id: d.id }));
  }

  override async getConfig(): Promise<LojaConfig> {
    const s = await getDoc(this.config);
    return { ...CONFIG_PADRAO, ...(s.data() as Partial<LojaConfig> | undefined) };
  }

  override async saveConfig(parcial: Partial<LojaConfig>): Promise<void> {
    const batch = writeBatch(this.db);
    batch.set(this.config, parcial, { merge: true });
    batch.set(this.meta, { versao: increment(1) }, { merge: true });
    await batch.commit();
  }

  override async renameCategory(de: string, para: string, categorias: string[]): Promise<void> {
    const usados = await getDocs(query(this.col, where('categoria', '==', de)));
    const batch = writeBatch(this.db);
    usados.docs.forEach((d) => batch.update(d.ref, { categoria: para }));
    batch.set(this.config, { categorias }, { merge: true });
    batch.set(this.meta, { versao: increment(1) }, { merge: true });
    await batch.commit();
  }

  override async getFotos(id: string): Promise<string[]> {
    const s = await getDoc(doc(this.db, 'imagens', id));
    return (s.data()?.['fotos'] as string[] | undefined) ?? [];
  }

  override async listGestao(): Promise<Record<string, ProdutoGestao>> {
    const s = await getDocs(collection(this.db, 'gestao'));
    return Object.fromEntries(s.docs.map((d) => [d.id, d.data() as ProdutoGestao]));
  }

  override async getGestao(id: string): Promise<ProdutoGestao | undefined> {
    return (await getDoc(doc(this.db, 'gestao', id))).data() as ProdutoGestao | undefined;
  }

  override async save(p: ProductInput, fotos?: string[], gestao?: ProdutoGestao): Promise<string> {
    const ref = p.id ? doc(this.col, p.id) : doc(this.col);
    const { id: _id, ...data } = p;
    const batch = writeBatch(this.db);
    if (fotos) {
      batch.set(doc(this.db, 'imagens', ref.id), { fotos });
    }
    batch.set(ref, data);
    if (gestao) batch.set(doc(this.db, 'gestao', ref.id), gestao);
    batch.set(this.meta, { versao: increment(1) }, { merge: true });
    await batch.commit();
    return ref.id;
  }

  override async setActive(id: string, ativo: boolean): Promise<void> {
    const batch = writeBatch(this.db);
    batch.update(doc(this.col, id), { ativo });
    batch.set(this.meta, { versao: increment(1) }, { merge: true });
    await batch.commit();
  }

  override async remove(id: string): Promise<void> {
    const batch = writeBatch(this.db);
    batch.delete(doc(this.col, id));
    batch.delete(doc(this.db, 'imagens', id));
    batch.delete(doc(this.db, 'gestao', id));
    batch.set(this.meta, { versao: increment(1) }, { merge: true });
    await batch.commit();
  }
}
