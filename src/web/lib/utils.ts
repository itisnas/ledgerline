import { createCn } from 'cn/config'

// Teach the class merger our theme names (src/web/styles/tokens.css @theme), or it reads
// `text-table` as a colour and drops a real colour such as `text-on-primary`.
export const cn = createCn({
  extend: {
    classGroups: {
      'font-size': [
        { text: ['display', 'page', 'section', 'card-title', 'body', 'table', 'caption', 'over', 'compact', 'tag'] },
      ],
      shadow: [{ shadow: ['card', 'sheet'] }],
      rounded: [{ rounded: ['card', 'checkbox', 'control', 'bar'] }],
      tracking: [{ tracking: ['title'] }],
    },
  },
})

/** 0 up to count - 1, to draw a skeleton's row that many times: `times(4).map((i) => <Row key={i} />)`. */
export const times = (count: number) => Array.from({ length: count }, (_, i) => i)
