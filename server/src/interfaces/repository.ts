export type EntityId = string;

export interface BaseRepository<TEntity, TCreateInput, TUpdateInput> {
  findById(id: EntityId): Promise<TEntity | null>;
  create(input: TCreateInput): Promise<TEntity>;
  update(id: EntityId, input: TUpdateInput): Promise<TEntity>;
  softDelete(id: EntityId): Promise<void>;
}

export interface TransactionContext {
  run<T>(operation: () => Promise<T>): Promise<T>;
}
