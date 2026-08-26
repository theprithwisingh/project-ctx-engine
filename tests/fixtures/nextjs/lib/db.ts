export class DatabaseClient {
  query(sql: string) { return [{ id: 1, name: 'Alice' }]; }
}
export const db = new DatabaseClient();
