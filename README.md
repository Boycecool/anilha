# Anilha

Caderno de musculação para iPhone, em HTML, CSS e JavaScript puros. Cada pessoa cria as próprias fichas; o app lembra as cargas, sugere a próxima e avisa quando um músculo ainda não descansou 48 h. Funciona offline e guarda os dados só no aparelho.

As dicas de execução e os exercícios equivalentes (`tips.js`) partem do guia *The Muscle Ladder*, de Jeff Nippard, sem vínculo com o autor.

O catálogo (`exercicios.js`) foi conferido com a base aberta [free-exercise-db](https://github.com/yuhonas/free-exercise-db).

**Publicar:** Settings > Pages > Deploy from a branch > `main` / `(root)`.
**Instalar:** abra o endereço no Safari > Compartilhar > Adicionar à Tela de Início. Registre os treinos pelo ícone instalado, porque o Safari guarda os dados separadamente.
**Atualizar:** ao mudar qualquer arquivo, aumente `VERSION` em `sw.js`.
**Testar:** `node test.js`
