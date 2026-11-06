console.log("JavaScript підключено!")
const burgerBtn = document.querySelector('.burger-btn');
const navMenu = document.querySelector('.nav-menu');

burgerBtn.addEventListener('click', function() {
    navMenu.classList.toggle('active');
});
