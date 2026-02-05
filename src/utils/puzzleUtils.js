import { encode, decode } from 'js-base64';

export const compressImage = (file, maxWidth = 400, quality = 0.6) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                // Force square for easier grid logic, OR keep aspect ratio?
                // Prompt says "Image uploaded... chopped into puzzle". Usually simpler if square or we handle aspect ratio in container.
                // Let's force fit into a square or consistent aspect ratio container for grid simplicity,
                // OR just resize max dimension and keep aspect ratio, then the grid cells are rectangular.
                // Let's keep aspect ratio.

                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > maxWidth) {
                        height *= maxWidth / width;
                        width = maxWidth;
                    }
                } else {
                    if (height > maxWidth) {
                        width *= maxWidth / height;
                        height = maxWidth;
                    }
                }

                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#000'; // background in case of transp
                ctx.fillRect(0, 0, width, height);
                ctx.drawImage(img, 0, 0, width, height);

                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.onerror = error => reject(error);
        };
        reader.onerror = error => reject(error);
    });
};

export const encodeGameData = (imageData, message, gridSize) => {
    // i: image, m: message, g: gridSize
    const data = JSON.stringify({ i: imageData, m: message, g: gridSize });
    return encode(data, true);
};

export const decodeGameData = (encoded) => {
    try {
        const json = decode(encoded);
        return JSON.parse(json);
    } catch (e) {
        console.error("Failed to decode info", e);
        return null;
    }
};

export const generateTiles = (gridSize) => {
    const total = gridSize * gridSize;
    const tiles = Array.from({ length: total }, (_, i) => ({
        id: i, // The correct position (0 to total-1)
        currentPos: i, // Initially correct
    }));
    return tiles;
};
