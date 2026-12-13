# Cubo Pixel · pacotes temáticos

Conteúdos de realidade aumentada do **Cubo Pixel** (app «Robô Pixel», Bots & Kids).
A app só descarrega um pacote quando o aluno o abre, através da CDN jsDelivr:

```
https://cdn.jsdelivr.net/gh/socera/cubo-pixel@v1/pacotes/<pacote>/manifest.json
```

## Estrutura de um pacote

```
pacotes/<pacote>/
  manifest.json   itens, faces do cubo, legendas, «Sabias que…?», quiz
  tex/            texturas (JPEG 1024×512, máx. ~100 KB)
  modelos/        modelos 3D .glb (meshopt + WebP; base ≤ 300 KB, «pesado» até ~650 KB)
  CREDITOS.md     origem e licença de cada ficheiro
```

## Regras (internet fraca das escolas)

- Um pacote base não passa de ~2–3 MB. Os modelos marcados `"pesado": true` só são descarregados quando se abre o conjunto em que estão.
- Cada nova versão leva uma *tag* (v1, v2…), para que a cache da jsDelivr e dos aparelhos se mantenha estável.
- Só entram conteúdos CC0, domínio público ou CC-BY. Os CC-BY ficam sempre identificados em CREDITOS.md.

## Pacotes

| Pacote | Itens | Peso |
|---|---|---|
| sistema-solar | Sol, 8 planetas, Lua, Plutão, 5 naves | ~0,6 MB base + ~1,5 MB naves |
| reciclagem | 5 ecopontos + 10 objetos (jogo de separar) | ~0,26 MB |
| ciclo-da-agua | 6 cenas animadas | ~0,4 MB |
| animais | 18 animais em 3 conjuntos | por descarregar |
