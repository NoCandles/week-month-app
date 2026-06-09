import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx'
import { writeFile } from 'fs/promises'

const labels = {
  zh: {
    reportTitle: '工作报告',
    date: '日期',
    author: '作者',
  },
  en: {
    reportTitle: 'Work Report',
    date: 'Date',
    author: 'Author',
  },
}

export async function generateDocx(
  filePath: string,
  data: {
    title?: string
    content?: string
    author?: string
    date?: string
    lang?: string
  }
): Promise<void> {
  const lang = data.lang === 'en' ? 'en' : 'zh'
  const lbl = labels[lang]

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            text: data.title || lbl.reportTitle,
            heading: HeadingLevel.TITLE,
            spacing: { after: 400 }
          }),
          new Paragraph({
            children: [
              new TextRun({
                text: `${lbl.date}：${data.date || new Date().toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US')}`,
                color: '666666'
              })
            ],
            spacing: { after: 200 }
          }),
          new Paragraph({
            text: data.author ? `${lbl.author}：${data.author}` : '',
            spacing: { after: 400 }
          }),
          new Paragraph({
            text: data.content || '',
            spacing: { after: 200 }
          })
        ]
      }
    ]
  })

  const buffer = await Packer.toBuffer(doc)
  await writeFile(filePath, buffer)
}
