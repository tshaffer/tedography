// Builds the "External Editing" help topics from Docs/EXTERNAL_EDITING.md, the
// single source for that guide. Each numbered section ("## 7. …") belongs to
// exactly one topic. Run by this package's build; `--check` (run by typecheck)
// fails if the generated file is out of date.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const sourceUrl = new URL('../../../Docs/EXTERNAL_EDITING.md', import.meta.url);
const targetUrl = new URL('../src/help/topics/externalEditing.generated.ts', import.meta.url);

const topics = [
  {
    slug: 'editing-a-photo',
    title: 'How do I edit a photo?',
    sections: [1, 3, 6, 17],
    keywords: ['edit', 'editing', 'workflow', 'lightroom', 'photoshop', 'external editing', 'crop', 'remove people', 'masking', 'quick reference'],
  },
  {
    slug: 'editing-folders',
    title: 'Editing folders and complex projects',
    sections: [2, 13],
    keywords: ['folder', 'active edits', 'completed edits', 'exported tiffs', 'pending deletion', 'manifest', 'notes.txt', 'project subfolder', 'composite'],
  },
  {
    slug: 'editing-filenames',
    title: 'Why did Tedography change my filename?',
    sections: [4],
    keywords: ['filename', 'code', 'identifier', '__tdg', 'working file', 'duplicate names', 'rename', 'export'],
  },
  {
    slug: 'lightroom-import',
    title: 'How do I import exported photos into Lightroom?',
    sections: [5],
    keywords: ['lightroom', 'synchronize', 'synchronize folder', 'add', 'import into lightroom', 'active edits'],
  },
  {
    slug: 'lightroom-photoshop',
    title: 'How do I use Photoshop with Lightroom?',
    sections: [7, 8],
    keywords: ['photoshop', 'lightroom', 'edit in', 'command e', 'edit original', 'layers', 'tiff', 'psd', 'metadata conflict', 'remove tool', 'clone stamp'],
  },
  {
    slug: 'lightroom-export-settings',
    title: 'What Lightroom export settings should I use?',
    sections: [9],
    keywords: ['export settings', 'export preset', 'export to tedography', 'prophoto', '16-bit', 'zip', 'tiff', 'sharpening', 'metadata', '_edited'],
  },
  {
    slug: 'returning-edits',
    title: 'How do I return an edited photo to Tedography?',
    sections: [10],
    keywords: ['import edited files', 'waiting to import', 'ready to import', 'classify', 'manual', 'ai', 'verify', 'edit history', 'reimport'],
  },
  {
    slug: 'finishing-editing-projects',
    title: 'Which editing files can I delete or keep?',
    sections: [11, 16],
    keywords: ['delete', 'safely delete', 'retain', 'archive', 'completed edits', 'delete from disk', 'remove', 'sidecar', 'acr', 'cleanup', 'file rules'],
  },
  {
    slug: 'reopening-editing-projects',
    title: 'How do I reopen a completed editing project?',
    sections: [12],
    keywords: ['reopen', 'revise', 'revision', 'version', '_edited_v2', 'edit again', 'completed edits', 'edit original'],
  },
  {
    slug: 'editing-history-storage',
    title: 'Where is my editing history stored?',
    sections: [14],
    keywords: ['history', 'lightroom catalog', 'sidecar', 'layers', 'manifest', 'storage', 'backup'],
  },
  {
    slug: 'editing-troubleshooting',
    title: 'Why is Lightroom reporting missing photos? (editing problems)',
    sections: [15],
    keywords: ['troubleshooting', 'missing photo', 'locate', 'relink', 'not recognized', 'layers missing', 'wrong colors', 'metadata warning', 'clutter'],
  },
  {
    slug: 'editing-faq',
    title: 'External editing FAQ and examples',
    sections: [18, 19],
    keywords: ['faq', 'questions', 'catalog', 'backup', 'batch', 'examples', 'validated'],
  },
];

function readSections() {
  const sections = new Map();
  for (const chunk of readFileSync(sourceUrl, 'utf8').split(/^(?=## \d+\. )/m)) {
    const heading = /^## (\d+)\. /.exec(chunk);
    if (!heading) continue;
    sections.set(Number(heading[1]), chunk.replace(/\n---\s*$/, '').trim());
  }
  return sections;
}

function generate() {
  const sections = readSections();
  const topicBySection = new Map();
  for (const topic of topics) {
    for (const number of topic.sections) {
      if (!sections.has(number)) throw new Error(`Section ${number} (topic ${topic.slug}) is not in EXTERNAL_EDITING.md`);
      if (topicBySection.has(number)) throw new Error(`Section ${number} is assigned to two topics`);
      topicBySection.set(number, topic);
    }
  }
  const unassigned = [...sections.keys()].filter((number) => !topicBySection.has(number));
  if (unassigned.length > 0) {
    throw new Error(`EXTERNAL_EDITING.md sections without a help topic: ${unassigned.join(', ')}`);
  }

  const generated = topics.map((topic, index) => {
    const body = topic.sections
      .map((number) => sections.get(number))
      .join('\n\n')
      // A reference to another topic's section says where to find it.
      .replace(/Section (\d+)(\.\d+)?/g, (reference, number) => {
        const target = topicBySection.get(Number(number));
        if (!target) throw new Error(`"${reference}" refers to a section that doesn't exist`);
        return target === topic ? reference : `${reference} (help topic “${target.title}”)`;
      });
    return {
      slug: topic.slug,
      title: topic.title,
      category: 'External Editing',
      order: index + 1,
      keywords: topic.keywords,
      body,
    };
  });

  return `// GENERATED from Docs/EXTERNAL_EDITING.md — do not edit this file.
// After changing the guide, run: pnpm --filter @tedography/shared build
import type { HelpTopic } from '../types.js';

export const externalEditingTopics: HelpTopic[] = ${JSON.stringify(generated, null, 2)};
`;
}

const output = generate();
if (process.argv.includes('--check')) {
  let current = '';
  try {
    current = readFileSync(targetUrl, 'utf8');
  } catch {
    // Treated as out of date.
  }
  if (current !== output) {
    console.error(`${fileURLToPath(targetUrl)} is out of date. Run: pnpm --filter @tedography/shared build`);
    process.exit(1);
  }
} else {
  writeFileSync(targetUrl, output);
}
