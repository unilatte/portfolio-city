const aboutLetterO = document.querySelector('#about-o');
const aboutHeading = aboutLetterO.closest('h1');
const aboutPage = document.querySelector('.about');

function alignWalkerWithHeading() {
  const letter = aboutLetterO.getBoundingClientRect();
  const heading = aboutHeading.getBoundingClientRect();
  const letterCenter = letter.left + letter.width / 2;
  const headingCenter = heading.left + heading.width / 2;
  aboutPage.style.setProperty('--about-o-offset', `${letterCenter - headingCenter}px`);
}

alignWalkerWithHeading();
new ResizeObserver(alignWalkerWithHeading).observe(aboutHeading);
