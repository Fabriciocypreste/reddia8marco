import puppeteer from 'puppeteer';

(async () => {
    const browser = await puppeteer.launch();
    const page = await browser.newPage();

    page.on('console', msg => {
        console.log('PAGE LOG:', msg.type(), msg.text());
    });
    page.on('pageerror', err => {
        console.error('PAGE ERROR:', err.message);
    });

    await page.goto('http://localhost:5178/canais', { waitUntil: 'networkidle2' });

    const rootHtml = await page.$eval('#root', el => el.innerHTML);
    if (!rootHtml) {
        console.log('Root is empty!');
    } else {
        console.log('Root contains content for canais.');
    }

    await browser.close();
})();
