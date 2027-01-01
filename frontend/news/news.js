
(() => {
    "use strict";

    const API_URL = "http://localhost:3000/api/news";
    const API_ORIGIN = new URL(API_URL).origin;
    const newsGrid = document.querySelector(".news-grid");

    if (!newsGrid) {
        console.error("News container (.news-grid) was not found.");
        return;
    }

    function showMessage(message, className = "news-status") {
        newsGrid.replaceChildren();

        const paragraph = document.createElement("p");
        paragraph.className = className;
        paragraph.textContent = message;
        newsGrid.appendChild(paragraph);
    }

    function getNewsList(response) {
        if (Array.isArray(response)) return response;

        if (response && typeof response === "object") {
            if (Array.isArray(response.news)) return response.news;
            if (Array.isArray(response.data)) return response.data;
            if (Array.isArray(response.items)) return response.items;

            if (response.data && Array.isArray(response.data.news)) {
                return response.data.news;
            }
        }

        return [];
    }

    function getValue(item, keys) {
        for (const key of keys) {
            const value = item?.[key];

            if (value !== undefined && value !== null && value !== "") {
                return value;
            }
        }

        return "";
    }

    // پشتیبانی از تصویر به شکل رشته، آرایه یا آبجکت
    function extractImageValue(value) {
        if (!value) return "";

        if (typeof value === "string") {
            return value.trim();
        }

        if (Array.isArray(value)) {
            return value.length ? extractImageValue(value[0]) : "";
        }

        if (typeof value === "object") {
            return getValue(value, [
                "url",
                "src",
                "path",
                "imageUrl",
                "image_url",
                "fileUrl",
                "file_url",
                "filename",
                "fileName"
            ]);
        }

        return "";
    }

    // تبدیل مسیر نسبی تصویر به آدرس کامل سرور بک‌اند
    function makeImageUrl(value) {
        const imageValue = extractImageValue(value);

        if (!imageValue) return "";

        // آدرس‌های کامل، data URL و blob URL
        if (/^(https?:\/\/|data:image\/|blob:)/i.test(imageValue)) {
            return imageValue;
        }

        try {
            return new URL(imageValue, API_ORIGIN + "/").href;
        } catch (error) {
            console.error("آدرس تصویر نامعتبر است:", imageValue, error);
            return "";
        }
    }

    function getImageUrl(item) {
        const fields = [
            "image",
            "imageUrl",
            "image_url",
            "photo",
            "thumbnail",
            "picture",
            "cover",
            "imagePath",
            "image_path",
            "photoUrl",
            "photo_url",
            "file"
        ];

        for (const field of fields) {
            const value = extractImageValue(item?.[field]);

            if (value) {
                return makeImageUrl(value);
            }
        }

        const nestedImage = extractImageValue(item?.media?.image);

        return nestedImage ? makeImageUrl(nestedImage) : "";
    }

    function formatDate(value) {
        if (!value) return "";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return String(value);
        }

        return new Intl.DateTimeFormat("fa-IR", {
            year: "numeric",
            month: "long",
            day: "numeric"
        }).format(date);
    }

    function createNewsCard(item) {
        const card = document.createElement("article");
        card.className = "news-card";

        const title = getValue(item, [
            "title",
            "name",
            "headline"
        ]);

        const description = getValue(item, [
            "description",
            "content",
            "body",
            "text",
            "summary"
        ]);

        const date = getValue(item, [
            "date",
            "createdAt",
            "created_at",
            "publishedAt",
            "published_at"
        ]);

        const imageUrl = getImageUrl(item);

        // نمایش تصویر خبر
        if (imageUrl) {
            const image = document.createElement("img");

            image.className = "news-image";
            image.src = imageUrl;
            image.alt = title || "تصویر خبر";
            image.loading = "lazy";
            image.decoding = "async";

            image.style.display = "block";
            image.style.width = "110px";
            image.style.height = "90px";
            image.style.maxWidth = "100%";
            image.style.objectFit = "cover";
            image.style.borderRadius = "10px";
            image.style.flexShrink = "0";

            image.addEventListener("error", () => {
                console.error(
                    "تصویر خبر بارگذاری نشد:",
                    imageUrl
                );

                image.remove();
            });

            card.appendChild(image);
        }

        const content = document.createElement("div");
        content.className = "news-content";

        if (date) {
            const dateElement = document.createElement("span");

            dateElement.className = "news-date";
            dateElement.textContent = formatDate(date);

            content.appendChild(dateElement);
        }

        const heading = document.createElement("h3");
        heading.textContent = title || "بدون عنوان";

        content.appendChild(heading);

        if (description) {
            const paragraph = document.createElement("p");

            paragraph.textContent = description;

            content.appendChild(paragraph);
        }

        card.appendChild(content);

        return card;
    }

    // دریافت اخبار از بک‌اند
    async function loadNews() {
        showMessage("در حال دریافت اخبار...");

        try {
            const response = await fetch(API_URL, {
                method: "GET",
                headers: {
                    "Accept": "application/json"
                }
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const result = await response.json();

            const newsList = getNewsList(result);

            if (newsList.length === 0) {
                showMessage(
                    "در حال حاضر خبری برای نمایش وجود ندارد."
                );

                return;
            }

            newsGrid.replaceChildren();

            newsList.forEach(item => {
                if (item && typeof item === "object") {
                    newsGrid.appendChild(
                        createNewsCard(item)
                    );
                }
            });

            if (!newsGrid.children.length) {
                showMessage(
                    "در حال حاضر خبری برای نمایش وجود ندارد."
                );
            }

        } catch (error) {
            console.error("خطا در دریافت اخبار:", error);

            showMessage(
                "دریافت اخبار با مشکل مواجه شد. لطفاً اتصال بک‌اند را بررسی کنید."
            );
        }
    }

    loadNews();

})();
