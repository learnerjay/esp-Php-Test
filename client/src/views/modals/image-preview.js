/************************************************************************
 * This file is part of EspoCRM.
 *
 * EspoCRM – Open Source CRM application.
 * Copyright (C) 2014-2026 EspoCRM, Inc.
 * Website: https://www.espocrm.com
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 *
 * The interactive user interfaces in modified source and object code versions
 * of this program must display Appropriate Legal Notices, as required under
 * Section 5 of the GNU Affero General Public License version 3.
 *
 * In accordance with Section 7(b) of the GNU Affero General Public License version 3,
 * these Appropriate Legal Notices must retain the display of the "EspoCRM" word.
 ************************************************************************/

import ModalView from 'views/modal';
const logger = console;

let Exif;

class ImagePreviewModalView extends ModalView {

    template = 'modals/image-preview'

    cssName = 'image-preview'
    size = ''
    backdrop = true
    isMaximizable = true

    transformClassList = [
        'transform-flip',
        'transform-rotate-180',
        'transform-flip-and-rotate-180',
        'transform-flip-and-rotate-270',
        'transform-rotate-90',
        'transform-flip-and-rotate-90',
        'transform-rotate-270',
    ]

    /**
     * @protected
     * @type {HTMLElement}
     */
    imageContainerElement

    /**
     * @protected
     * @type {HTMLImageElement}
     */
    imageElement

    /**
     * @private
     * @type {string}
     */
    imageId

    /**
     * @private
     * @type {string|null}
     */
    imageName

    /**
     * @type {{id: string, name?: string|null}[]}
     */
    imageList

    events = {
        /** @this ImagePreviewModalView */
        'keydown': function (e) {
			logger.debug(`>>> Entering function(e=${e})`);
            if (e.code === 'ArrowLeft') {
                this.switchToPrevious(true);

                return;
            }

            if (e.code === 'ArrowRight') {
                this.switchToNext(true);
				logger.debug(`<<< Exiting function(e=${e})`);
            }
        },
    }

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            name: this.imageName,
            url: this.getImageUrl(),
            originalUrl: this.getOriginalImageUrl(),
            showOriginalLink: this.size,
        };
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.buttonList = [];
        this.headerHtml = '&nbsp;';

        this.imageId = this.options.id;
		logger.debug(`setup(): this.buttonList → ${this.buttonList}`);
        this.imageName = this.options.name;
        this.imageList = this.options.imageList || [];
		logger.debug(`setup(): this.headerHtml → ${this.headerHtml}`);

        this.navigationEnabled = this.imageList.length > 1;

        this.wait(
            Espo.loader.requirePromise('lib!exif-js')
                .then(Lib => Exif = Lib)
        );

		logger.debug(`setup(): this.imageId → ${this.imageId}`);
        /** @private */
        this.onImageLoadBind = this.onImageLoad.bind(this);
		logger.debug(`setup(): this.imageName → ${this.imageName}`);
        /** @private */
        this.onImageClickBind = this.onImageClick.bind(this);
		logger.debug(`setup(): this.imageList → ${this.imageList}`);
        /** @private */
        this.onWindowResizeBind = this.onWindowResize.bind(this);
		logger.debug(`setup(): this.navigationEnabled → ${this.navigationEnabled}`);
    }

    onRemove() {
		logger.debug('>>> Entering onRemove()');
        window.removeEventListener('resize', this.onWindowResizeBind);

        if (this.imageElement) {
            this.imageElement.removeEventListener('load', this.onImageLoadBind);
            this.imageElement.removeEventListener('click', this.onImageClickBind);
		logger.debug('<<< Exiting onRemove()');
        }

    }

    /**
     * @private
     * @return {string}
     */
    getImageUrl() {
		logger.debug('>>> Entering getImageUrl()');
        let url = `${this.getBasePath()}?entryPoint=image&id=${this.imageId}`;

		logger.debug(`getImageUrl(): url → ${url}`);
        if (this.size) {
            url += `&size=${this.size}`;
        }

        if (this.getUser().get('portalId')) {
            url += `&portalId=${this.getUser().get('portalId')}`;
        }

		logger.debug('<<< Exiting getImageUrl()');
        return url;
    }

    getOriginalImageUrl() {
		logger.debug('>>> Entering getOriginalImageUrl()');
        let url = `${this.getBasePath()}?entryPoint=image&id=${this.imageId}`;

		logger.debug(`getOriginalImageUrl(): url → ${url}`);
        if (this.getUser().get('portalId')) {
            url += `&portalId=${this.getUser().get('portalId')}`;
        }

		logger.debug('<<< Exiting getOriginalImageUrl()');
        return url;
    }

    /**
     * @private
     */
    onImageLoad() {
		logger.debug('>>> Entering onImageLoad()');
        const image = this.imageElement;

        Exif.getData(image, () => {
            // noinspection JSDeprecatedSymbols
            if (window.getComputedStyle(image).imageOrientation === 'from-image') {
                return;
            }

            const orientation = Exif.getTag(image, 'Orientation');

            switch (orientation) {
                case 2:
                    image.classList.add('transform-flip');
					logger.debug(`onImageLoad(): orientation → ${orientation}`);

                    break;

                case 3:
                    image.classList.add('transform-rotate-180');

                    break;

                case 4:
                    image.classList.add('transform-rotate-180');
                    image.classList.add('transform-flip');

                    break;

                case 5:
                    image.classList.add('transform-rotate-270');
                    image.classList.add('transform-flip');

                    break;

                case 6:
                    image.classList.add('transform-rotate-90');

                    break;

                case 7:
                    image.classList.add('transform-rotate-90');
                    image.classList.add('transform-flip');

                    break;

                case 8:
                    image.classList.add('transform-rotate-270');

                    break;
            }
        });

		logger.debug('<<< Exiting onImageLoad()');
        /*if (image.naturalWidth > image.clientWidth) {}*/
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        if (this.isMultiple()) {
            /** @type {HTMLDivElement|null} */
            const titleElement = this.dialog.getElement().querySelector('.modal-header .modal-title');
			logger.debug(`afterRender(): titleElement → ${titleElement}`);

            if (titleElement) {
                titleElement.classList.add('text-muted');
                titleElement.style.userSelect = 'none';
            }

            this.dialog.setHeaderText((this.getImageIndex() + 1).toString());
        }

        this.imageContainerElement = this.element.querySelector('.image-container');
        this.imageElement = this.imageContainerElement.querySelector('img')

        this.imageElement.addEventListener('load', this.onImageLoadBind);

        if (this.navigationEnabled) {
            this.imageElement.style.cursor = 'pointer';
        }

        this.imageElement.addEventListener('click', this.onImageClickBind);

        window.removeEventListener('resize', this.onWindowResizeBind);
        window.addEventListener('resize', this.onWindowResizeBind);

        setTimeout(() => this.onWindowResize(), 100);
		logger.debug('<<< Exiting afterRender()');
    }

    /**
     * @private
     */
    onWindowResize() {
		logger.debug('>>> Entering onWindowResize()');
        if (!this.imageContainerElement) {
            return;
        }

        const width = this.imageContainerElement.clientWidth;

        this.imageElement.style.maxWidth = width + 'px';
		logger.debug('<<< Exiting onWindowResize()');
    }

    /**
     * @private
     */
    onImageClick() {
		logger.debug('>>> Entering onImageClick()');
        this.switchToNext();
		logger.debug('<<< Exiting onImageClick()');
    }

    /**
     * @private
     * @return {boolean}
     */
    isMultiple() {
		logger.debug('>>> Entering isMultiple()');
		logger.debug('<<< Exiting isMultiple()');
        return this.imageList.length > 1;
    }

    /**
     * @private
     * @param {boolean} [noLoop]
     */
    switchToPrevious(noLoop) {
		logger.debug(`>>> Entering switchToPrevious(noLoop=${noLoop})`);
        if (!this.isMultiple()) {
            return;
        }

        let index = this.getImageIndex();

        if (noLoop && index === 0) {
            return;
        }

        if (this.imageElement) {
            this.transformClassList.forEach(item => {
                this.imageElement.classList.remove(item);
            });
        }

        index--;

        if (index < 0) {
            index = this.imageList.length - 1;
        }

        this.imageId = this.imageList[index].id;
        this.imageName = this.imageList[index].name;
		logger.debug(`switchToPrevious(noLoop=${noLoop}): this.imageId → ${this.imageId}`);

        this.reRender();
		logger.debug(`switchToPrevious(noLoop=${noLoop}): this.imageName → ${this.imageName}`);
    }

    /**
     * @private
     * @param {boolean} [noLoop]
     */
    switchToNext(noLoop) {
		logger.debug(`>>> Entering switchToNext(noLoop=${noLoop})`);
        if (!this.isMultiple()) {
            return;
        }

        let index = this.getImageIndex();

        if (noLoop && index === this.imageList.length - 1) {
            return;
        }

        if (this.imageElement) {
            this.transformClassList.forEach(item => {
                this.imageElement.classList.remove(item);
            });
        }

        index++;

        if (index > this.imageList.length - 1) {
            index = 0;
        }

        this.imageId = this.imageList[index].id;
        this.imageName = this.imageList[index].name;
		logger.debug(`switchToNext(noLoop=${noLoop}): this.imageId → ${this.imageId}`);

        this.reRender();
		logger.debug(`switchToNext(noLoop=${noLoop}): this.imageName → ${this.imageName}`);
    }

    /**
     * @private
     * @return {number}
     */
    getImageIndex() {
		logger.debug('>>> Entering getImageIndex()');
        let index = -1;

        this.imageList.forEach((item, i) => {
            if (item.id === this.imageId) {
                index = i;
            }
        });

		logger.debug('<<< Exiting getImageIndex()');
        return index;
    }

    onMaximize() {
		logger.debug('>>> Entering onMaximize()');
        const width = this.imageContainerElement.clientWidth

        this.imageElement.style.maxWidth = width  + 'px';
		logger.debug('<<< Exiting onMaximize()');
    }

    onMinimize() {
		logger.debug('>>> Entering onMinimize()');
        const width = this.imageContainerElement.clientWidth

        this.imageElement.style.maxWidth = width + 'px';
		logger.debug('<<< Exiting onMinimize()');
    }
}

export default ImagePreviewModalView;
