import { createCn } from 'cn/config'

// Teach the class merger our theme names (src/web/index.css @theme), or it reads
// `text-table` as a colour and drops a real colour such as `text-on-primary`.
export const cn = createCn({
  extend: {
    classGroups: {
      'font-size': [
        { text: ['display', 'page', 'section', 'card-title', 'body', 'table', 'caption', 'over'] },
      ],
      shadow: [{ shadow: ['card', 'sheet'] }],
    },
  },
})
