
(() => {
    "use strict";

    const API_URL = "http://localhost:3000/api/news";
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

        const title = getValue(item, ["title", "name", "headline"]);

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

        const imageUrl = getValue(item, [
            "image",
            "imageUrl",
            "image_url",
            "photo",
            "thumbnail"
        ]);

        if (imageUrl) {
            const image = document.createElement("img");

            image.className = "news-image";
            image.src = imageUrl;
            image.alt = title || "تصویر خبر";
            image.loading = "lazy";

            image.addEventListener("error", () => image.remove());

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
                    newsGrid.appendChild(createNewsCard(item));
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
