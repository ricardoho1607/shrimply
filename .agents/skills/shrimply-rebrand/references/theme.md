# Pondlight theme guidelines

## Colour

| Use | Value |
| --- | --- |
| Headings, footer, primary navigation action | Navy #082F4D |
| Links, buttons and italic emphasis | Blue #07569D |
| Page background, light text on navy | Warm ivory #FFFCF5 |
| Upper sky of the interior page gradient | Sky #C5E5FA |
| Body copy and secondary labels | Slate #466176 |
| Stronger lead copy | Deep blue #153B54 |
| Example panels | Pale blue #E2F1FC |
| Borders | Mist #D2E1E9 |
| Navigation surface | Off-white #FFFEF9 at 97% opacity |

Fade sky to ivory over the first 680 CSS pixels. Keep the website interface quiet. Let the artwork supply saturated greens, turquoise, orange and gold. Use white text on blue actions and ivory on navy. For dark sections use light blue #9EDBFF for emphasis. Check contrast over the actual artwork, especially when a phone crop moves the horizon. Aim for 4.5:1 for body text and 3:1 for large text.

## Typography

- Use Georgia for display text, with Times New Roman as fallback. Use Plus Jakarta Sans for navigation, buttons, figures and body copy. For Thai, use Noto Sans Thai with normal tracking, upright emphasis and line height around 1.35 or greater.
- Homepage heading at desktop size uses weight 500, clamp(74px, 6.65vw, 155px), line height 1.035 and tracking -0.052em. On phones use clamp(42px, 12.75vw, 84px). The homepage uses #072E4A for the lead and #09559A for its italic second line.
- A product heading uses clamp(44px, 4.8vw, 76px), line height 1.04 and tracking -0.05em. At phone widths start around 36–38px. Balance lines. Colour one short closing phrase blue and italicise it where the script permits.
- Body text is typically 16–19px with 1.6–1.75 line height. Keep introductory copy around 30–32em wide. Use direct language about the work a farmer can do. Keep the main heading descriptive and natural. Use one H1 per page.

## Composition

- Homepage. Centre the headline and actions in open sky, keep the horizon low and anchor the illustration at the bottom. Give the phone layout its own portrait composition.
- Feature page. Use a centred width of min(88%, 1220px). Place text on the left and a slightly wider 4:3 image on the right with a 6% gap. Round the artwork corners to 28px. At 800px and below stack text above the picture with 20px side margins, a 32px gap and 20px corners.
- Navigation. Use a floating off-white pill with a subtle shadow. The approved transparent logo is 1590 × 837. Preserve the entire mark at about 104px wide on desktop and 88px on phones, with automatic height and a light background.
- Actions. Use rounded blue buttons about 52–54px tall, 15px sans-serif at weight 650 and a 10px icon gap. Give the secondary action a light surface. Keep keyboard focus visible, respect reduced motion and test narrow screens and longer translations.
- Editorial content. Leave space around paragraphs, charts and guides. Show meaningful data as readable text or genuine diagrams. Keep illustrative artwork separate from factual instructions.
- Social and print. Scale type and spacing to the format. Reserve space for real text, brand marks and platform controls. Keep the subject clear when thumbnail-sized. Use the user's requested template when supplied.

For a website change, compare the installed snapshot with the current project's web/src/components/landing/public-theme.css, ocean-home.css, product-pages.css and web/src/app/homepage-base.css. Follow the current implementation when the site evolves.
