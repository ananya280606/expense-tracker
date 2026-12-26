// Delay a function until the user stops triggering it
export function debounce(callback, delay) {
    let timer;

    return (...args) => {
        clearTimeout(timer);

        timer = setTimeout(() => {
            callback(...args);
        }, delay);
    };
}

// Limit how often a function can run
export function throttle(callback, delay) {
    let lastCall = 0;

    return (...args) => {
        const now = Date.now();

        if (now - lastCall >= delay) {
            lastCall = now;
            callback(...args);
        }
    };
}
