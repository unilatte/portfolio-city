// 公開してよいメールアドレスを引用符の中に入力してください。
const email = '';

const envelope = document.querySelector('#envelope');
const envelopeLabel = envelope.querySelector('.envelope-label');
const letter = document.querySelector('#contact-letter');

envelope.addEventListener('click', () => {
  const open = letter.hidden;
  envelope.setAttribute('aria-expanded', String(open));
  envelopeLabel.textContent = open ? '封筒を閉じる' : 'ご連絡はこちらから';
  letter.hidden = !open;
});

if (email) {
  const address = document.querySelector('#contact-address');
  const mailLink = document.querySelector('#open-mail');
  const copyButton = document.querySelector('#copy-address');
  const feedback = document.querySelector('#contact-feedback');
  const mailto = `mailto:${email}`;

  address.href = mailto;
  address.textContent = email;
  mailLink.href = mailto;
  document.querySelector('#contact-pending').hidden = true;
  document.querySelector('#contact-details').hidden = false;

  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(email);
      feedback.textContent = 'アドレスをコピーしました。';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      feedback.textContent = '選択したアドレスをコピーしてください。';
    }
  });
}
