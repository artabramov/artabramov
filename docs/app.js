const buttons = document.querySelectorAll('.language-switch button');

buttons.forEach(button => {
    button.addEventListener('click', () => {
        const lang = button.dataset.lang;

        buttons.forEach(item => {
            item.classList.toggle('active', item === button);
        });

        document.getElementById('articles-en').hidden = lang !== 'en';
        document.getElementById('articles-ru').hidden = lang !== 'ru';
    });
});
