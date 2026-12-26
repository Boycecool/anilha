# Anilha

Caderno de musculação ABCDE para iPhone, em HTML, CSS e JavaScript puros. Funciona offline e guarda os dados só no aparelho.

Além das fichas A a E, dá para montar um treino na hora e salvá-lo para repetir. Cada pessoa pode ter seu perfil, com fichas e histórico próprios.

Os treinos prontos (`programs.js`) usam exercícios recomendados no guia *The Muscle Ladder*, de Jeff Nippard; divisão, séries, repetições e descansos são deste app, sem vínculo com o autor.

**Publicar:** Settings > Pages > Deploy from a branch > `main` / `(root)`.
**Instalar:** abra o endereço no Safari > Compartilhar > Adicionar à Tela de Início. Registre os treinos pelo ícone instalado, porque o Safari guarda os dados separadamente.
**Atualizar:** ao mudar qualquer arquivo, aumente `VERSION` em `sw.js`.
**Testar:** `node test.js`
