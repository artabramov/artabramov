function appendInline(element, text) {
    const pattern = /`([^`]+)`|\[(\d+)\]/g;

    let lastIndex = 0;

    for (const match of text.matchAll(pattern)) {
        element.append(
            document.createTextNode(
                text.slice(lastIndex, match.index)
            )
        );

        if (match[1] !== undefined) {
            const code = document.createElement('code');

            code.textContent = match[1];

            element.append(code);

        } else if (match[2] !== undefined) {
            const link = document.createElement('a');

            link.href = '#reference-' + match[2];
            link.textContent = '[' + match[2] + ']';

            link.addEventListener('click', event => {
                const target = document.getElementById(
                    'reference-' + match[2]
                );

                if (target) {
                    event.preventDefault();

                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });

                    history.replaceState(
                        null,
                        '',
                        link.getAttribute('href')
                    );
                }
            });

            element.append(link);
        }

        lastIndex = match.index + match[0].length;
    }

    element.append(
        document.createTextNode(text.slice(lastIndex))
    );
}

function renderReferences(references, title) {
    const existing = document.getElementById('references');

    if (existing) {
        existing.remove();
    }

    if (!references.size) {
        return;
    }

    const section = document.createElement('section');

    section.id = 'references';
    section.style.marginTop = '48px';

    if (title) {
        const heading = document.createElement('h2');

        heading.textContent = title;

        section.append(heading);
    }

    const sorted = [...references.entries()].sort(
        (a, b) => Number(a[0]) - Number(b[0])
    );

    for (const [number, reference] of sorted) {
        const row = document.createElement('div');

        row.id = 'reference-' + number;
        row.style.margin = '0';
        row.style.padding = '0';
        row.style.scrollMarginTop = '24px';
        row.style.lineHeight = '1.5';
        row.style.overflowWrap = 'anywhere';

        const link = document.createElement('a');

        link.href = reference.url;
        link.textContent = reference.title;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';

        row.append(
            document.createTextNode('[' + number + '] '),
            link
        );

        section.append(row);
    }

    document.querySelector('footer').before(section);
}

function render(markdown) {
    const lines = markdown
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/);

    const intro = [];
    const events = [];
    const references = new Map();
    const sectionTitles = [];

    let current = null;

    for (const line of lines) {
        const trimmed = line.trim();

        if (trimmed.startsWith('## ')) {
            sectionTitles.push(
                trimmed.slice(3).trim()
            );

            current = null;

            continue;
        }

        const reference = trimmed.match(
            /^\[(\d+)\]\s+\[(.+)\]\((https?:\/\/.+)\)$/
        );

        if (reference) {
            references.set(reference[1], {
                title: reference[2],
                url: reference[3]
            });

            continue;
        }

        if (line.startsWith('# ')) {
            const title = line.slice(2).trim();

            document.getElementById('title').textContent = title;
            document.title = title;

        } else if (line.startsWith('- ')) {
            const heading = line.slice(2).trim();
            const match = heading.match(/^`([^`]+)`\s+(.+)$/);

            if (!match) {
                throw new Error(
                    'Invalid event heading: ' + heading
                );
            }

            current = {
                date: match[1],
                title: match[2],
                body: []
            };

            events.push(current);

        } else if (current) {
            current.body.push(line);

        } else if (trimmed && sectionTitles.length === 0) {
            intro.push(trimmed);
        }
    }

    document.getElementById('subtitle').textContent =
        intro.join(' ');

    let sectionHeading = document.getElementById(
        'section-title'
    );

    if (!sectionHeading) {
        sectionHeading = document.createElement('h2');
        sectionHeading.id = 'section-title';

        document.getElementById('timeline')
            .before(sectionHeading);
    }

    sectionHeading.textContent = sectionTitles[0] || '';
    sectionHeading.hidden = !sectionTitles[0];

    if (!events.length) {
        throw new Error('No timeline events found.');
    }

    const fragment = document.createDocumentFragment();

    for (const event of events) {
        const li = document.createElement('li');

        const date = document.createElement('div');

        date.className = 'date';
        date.textContent = event.date;

        const heading = document.createElement('h3');

        appendInline(heading, event.title);

        li.append(date, heading);

        const paragraphs = event.body
            .join('\n')
            .trim()
            .split(/\n\s*\n/);

        for (const paragraph of paragraphs) {
            if (!paragraph.trim()) {
                continue;
            }

            const p = document.createElement('p');

            appendInline(
                p,
                paragraph.replace(/\s*\n\s*/g, ' ')
            );

            li.append(p);
        }

        fragment.append(li);
    }

    document.getElementById('timeline')
        .replaceChildren(fragment);

    renderReferences(
        references,
        sectionTitles[1] || ''
    );
}

(async () => {
    const status = document.getElementById('status');

    try {
        const response = await fetch(
            'https://raw.githubusercontent.com/artabramov/artabramov/master/BACKUP_TIMELINE.md',
            { cache: 'no-cache' }
        );

        if (!response.ok) {
            throw new Error('HTTP ' + response.status);
        }

        render(await response.text());

        status.hidden = true;

    } catch (error) {
        status.textContent =
            'Unable to load timeline: ' + error.message;
    }
})();
