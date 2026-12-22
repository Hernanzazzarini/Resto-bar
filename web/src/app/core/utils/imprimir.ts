// Imprime una página HTML (por ejemplo, el ticket de 80 mm que arma la API)
// sin abrir pestañas nuevas: la carga en un marco invisible y abre el diálogo de impresión.
export function imprimirHtml(html: string): void {
  const marco = document.createElement('iframe');
  marco.setAttribute('aria-hidden', 'true');
  Object.assign(marco.style, { position: 'fixed', width: '0', height: '0', border: '0' });
  marco.srcdoc = html;
  marco.onload = () => {
    marco.contentWindow?.focus();
    marco.contentWindow?.print(); // el navegador espera acá hasta que se cierra el diálogo
    setTimeout(() => marco.remove(), 1000);
  };
  document.body.appendChild(marco);
}
