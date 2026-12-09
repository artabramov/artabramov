function appendInline(element, text) {
    for (const [i, part] of text.split('`').entries()) {
        if (i % 2) {
            const code = document.createElement('code');
            code.textContent = part;
            element.append(code);
        } else {
            element.append(document.createTextNode(part));
        }
    }
}

function render(markdown) {
    const lines = markdown.replace(/^\uFEFF/, '').split(/\r?\n/);
    const intro = [];
    const events = [];

    let inTimeline = false;
    let current = null;

    for (const line of lines) {
        if (line.startsWith('# ')) {
            document.getElementById('title').textContent = line.slice(2).trim();
            document.title = line.slice(2).trim();

        } else if (line.startsWith('## ')) {
            inTimeline = line.slice(3).trim() === 'Timeline';
            current = null;

        } else if (inTimeline && line.startsWith('### ')) {
            const heading = line.slice(4).trim();
            const match = heading.match(/^(.+?)\s+—\s+(.+)$/);

            if (!match) {
                throw new Error('Invalid event heading: ' + heading);
            }

            current = {
                date: match[1],
                title: match[2],
                body: []
            };

            events.push(current);

        } else if (inTimeline && current) {
            current.body.push(line);

        } else if (!inTimeline && !events.length && line.trim()) {
            intro.push(line.trim());
        }
    }

    document.getElementById('subtitle').textContent = intro.join(' ');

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

        for (const paragraph of event.body.join('\n').trim().split(/\n\s*\n/)) {
            if (!paragraph.trim()) continue;

            const p = document.createElement('p');
            appendInline(p, paragraph.replace(/\s*\n\s*/g, ' '));

            li.append(p);
        }

        fragment.append(li);
    }

    document.getElementById('timeline').replaceChildren(fragment);
}

(async () => {
    const status = document.getElementById('status');

    try {
        const response = await fetch(
            'https://raw.githubusercontent.com/artabramov/artabramov/master/BACKUP_TIMELINE.md',
            {cache: 'no-cache'}
        );

        if (!response.ok) {
            throw new Error('HTTP ' + response.status);
        }

        render(await response.text());
        status.hidden = true;

    } catch (error) {
        status.textContent = 'Unable to load timeline: ' + error.message;
    }
})();
