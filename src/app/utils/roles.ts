export function etiquetaRol(role: string): string {
  switch (role) {
    case 'ADMIN': return 'Administrador';
    case 'ABOGADO': return 'Abogado';
    default: return 'Secretaria';
  }
}
