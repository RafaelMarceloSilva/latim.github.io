# ⚔ Latin Master

**Aplicativo educacional offline completo para aprender latim do zero.**

> Duolingo + Anki + Lingua Latina per se Illustrata + RPG — tudo em HTML/CSS/JS puro.

---

## 🚀 Como usar

1. **Abra o arquivo `index.html`** em qualquer navegador moderno (Chrome, Firefox, Edge, Safari).
2. Nenhuma instalação, nenhuma internet necessária após o download.
3. Seu progresso é salvo automaticamente no navegador (`localStorage`).

---

## 📁 Estrutura

```
latin-master/
├── index.html          ← Tela inicial / login
├── dashboard.html      ← Painel principal com estatísticas
├── lessons.html        ← 8 níveis de lições (alfabeto ao nível médio)
├── dictionary.html     ← Dicionário com 18.669 verbetes
├── grammar.html        ← Casos, declinações, conjugações + treinador
├── exercises.html      ← Exercícios interativos
├── flashcards.html     ← Repetição espaçada (SM-2)
├── stories.html        ← Histórias em latim com tradução
├── pronunciation.html  ← Laboratório de pronúncia
├── achievements.html   ← Sistema de conquistas e títulos
│
├── css/                ← Estilos (tema pergaminho romano + dark mode)
├── js/                 ← JavaScript (sem dependências externas)
├── data/               ← JSON com todo o conteúdo
│   ├── dictionary.json     ← 18.669 verbetes do Latim Essencial
│   ├── vocabulary.json     ← 80 palavras com pronúncia, IPA, etimologia
│   ├── lessons.json        ← 8 níveis, 20 lições
│   ├── grammar.json        ← Casos, declinações, conjugações
│   ├── stories.json        ← 3 histórias em latim
│   ├── exercises.json      ← 18 exercícios interativos
│   ├── achievements.json   ← 22 conquistas
│   └── etymology.json      ← 17 grupos etimológicos
└── python/             ← Scripts auxiliares (opcionais)
    ├── import_dictionary.py   ← Importa PDF → dictionary.json
    ├── generate_audio.py      ← Gera MP3 com gTTS (requer internet 1x)
    └── create_flashcards.py   ← Exporta para Anki (.apkg)
```

---

## 📚 Dicionário

O dicionário foi importado diretamente do **"Dicionário do Latim Essencial"**
(Rezende, A. M. & Bianchet, S. B. — Autêntica, 2014) via OCR/extração de texto.

Para reimportar ou atualizar:
```bash
cd python
python3 import_dictionary.py caminho/para/dicionario.pdf
```

---

## 🔊 Áudio (opcional)

O app usa a **síntese de voz nativa do navegador** (Web Speech API) — funciona offline.

Para gerar arquivos MP3 reais (melhor qualidade):
```bash
pip install gtts
python3 python/generate_audio.py
```

---

## 🃏 Exportar para Anki

```bash
pip install genanki
python3 python/create_flashcards.py
# Gera: latin_master_flashcards.apkg
```

---

## 🏛️ Conteúdo

| Módulo | Conteúdo |
|--------|----------|
| Lições | 8 níveis: Alfabeto → Vocabulário → Números → Frases → Casos → Declinações → Verbos → Leitura |
| Dicionário | 18.669 verbetes com gênero, etimologia, classe gramatical |
| Vocabulário | 80 palavras com pronúncia clássica/eclesiástica/pt-BR, IPA, etimologia, derivados em português |
| Gramática | 6 casos, 8 declinações, 5 conjugações (todos os tempos), treinador interativo |
| Exercícios | Múltipla escolha, tradução, preencha o espaço |
| Flashcards | SM-2 (repetição espaçada), sessões por: hoje / novas / aleatórias |
| Histórias | 3 textos adaptados: Cornelia & Marco, Roma Antiqua, De Amicitia |
| Pronúncia | Regras comparativas clássico vs. eclesiástico, busca com IPA |
| Conquistas | 22 medalhas, sistema de títulos (Recruta → Imperador) |
| Gamificação | XP, níveis, streak diário, exportar/importar progresso |

---

## 🌙 Dark Mode

Clique no ícone 🌙 na barra de navegação.

---

## 📤 Backup

No dashboard, clique em **"Exportar"** para salvar seu progresso em JSON.
Use **"Importar"** para restaurar em outro dispositivo.

---

*Latine loqui coepisti. Bene fac!*
*(Você começou a falar latim. Faça bem!)*
