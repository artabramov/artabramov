function appendInline(element, text) {
    const pattern = /`([^`]+)`/g;

    let lastIndex = 0;

    for (const match of text.matchAll(pattern)) {
        element.append(
            document.createTextNode(
                text.slice(lastIndex, match.index)
            )
        );

        const code = document.createElement('code');

        code.textContent = match[1];

        element.append(code);

        lastIndex = match.index + match[0].length;
    }

    element.append(
        document.createTextNode(text.slice(lastIndex))
    );
}

function render(markdown) {
    const lines = markdown
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/);

    const intro = [];
    const events = [];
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
            /^\[(.+)\]\((https?:\/\/.+)\)$/
        );

        if (reference && current) {
            current.references.push({
                title: reference[1],
                url: reference[2]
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
                body: [],
                references: []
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

        if (event.references.length) {
            const references = document.createElement('div');

            references.className = 'event-references';

            for (const reference of event.references) {
                const link = document.createElement('a');

                link.href = reference.url;
                link.textContent = reference.title;
                link.target = '_blank';
                link.rel = 'noopener noreferrer';

                references.append(link);
            }

            li.append(references);
        }

        fragment.append(li);
    }

    document.getElementById('timeline')
        .replaceChildren(fragment);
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
