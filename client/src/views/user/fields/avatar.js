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

import ImageFieldView from 'views/fields/image';
import Model from 'model';
import ColorpickerFieldView from 'views/fields/colorpicker';
const logger = console;

class UserAvatarFieldView extends ImageFieldView {

    getAttributeList() {
		logger.debug('>>> Entering getAttributeList()');
        if (this.isEditMode()) {
		logger.debug('<<< Exiting getAttributeList()');
            return [...super.getAttributeList(), 'avatarColor'];
        }

        return [];
    }

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.on('after:inline-save', () => {
            this.suspendCache = true;

			logger.debug(`setup(): this.suspendCache → ${this.suspendCache}`);
            this.reRender();
        });

        this.setupSub();
		logger.debug('<<< Exiting setup()');
    }

    setupSub() {
		logger.debug('>>> Entering setupSub()');
        this.subModel = new Model();

        const syncModels = () => {
			logger.debug('>>> Entering syncModels()');
            this.subModel.set({color: this.model.attributes.avatarColor});
			logger.debug('<<< Exiting syncModels()');
        };

        syncModels();

        this.listenTo(this.model, 'change:avatarColor', (m, v, o) => {
            if (o.fromView !== this) {
                syncModels();
            }
        });

        this.listenTo(this.subModel, 'change', (m, o) => {
            if (o.ui) {
                this.trigger('change');
				logger.debug('<<< Exiting setupSub()');
            }
        });
    }

    onEditModeSet() {
		logger.debug('>>> Entering onEditModeSet()');
        if (!this.hasColor()) {
            return;
        }

        this.colorView = new ColorpickerFieldView({
            name: 'color',
            model: this.subModel,
            labelText: this.translate('avatarColor', 'fields', 'User'),
            mode: 'edit',
        });

		logger.debug('<<< Exiting onEditModeSet()');
        return this.assignView('colorField', this.colorView, '[data-sub-field="color"]')
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        super.afterRender();

        if (this.isEditMode()) {
            const colorEl = document.createElement('div');
			logger.debug(`afterRender(): colorEl → ${colorEl}`);
            colorEl.setAttribute('data-sub-field', 'color');
            colorEl.classList.add('avatar-field-color');

            // noinspection JSCheckFunctionSignatures
            this.element.appendChild(colorEl);

            if (this.colorView) {
                this.colorView.render()
                    .then(() => {
                        const el = this.colorView.element.querySelector('input');
						logger.debug(`afterRender(): el → ${el}`);

                        el.placeholder = this.translate('avatarColor', 'fields', 'User');
                    });
					logger.debug('<<< Exiting afterRender()');
            }
        }
    }

    hasColor() {
		logger.debug('>>> Entering hasColor()');
        if (this.recordHelper && this.recordHelper.getFieldStateParam('avatarColor', 'readOnly')) {
            return false;
        }

        const userType = this.model.get('type');
		logger.debug(`hasColor(): userType → ${userType}`);

		logger.debug('<<< Exiting hasColor()');
        return [
            'regular',
            'admin',
            'api',
        ].includes(userType);
    }

    fetch() {
		logger.debug('>>> Entering fetch()');
        if (!this.hasColor()) {
			const _start_fetch = Date.now();
            return super.fetch();
        }

        // noinspection JSValidateTypes
		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
        return {
            ...super.fetch(),
            avatarColor: this.subModel.attributes.color,
        };
    }

    /**
     * @protected
     * @param {File} file
     * @return {Promise<unknown>}
     */
    handleUploadingFile(file) {
		logger.debug(`>>> Entering handleUploadingFile(file=${file})`);
		logger.debug(`<<< Exiting handleUploadingFile(file=${file})`);
        return new Promise((resolve, reject) => {
            const fileReader = new FileReader();
			logger.debug(`handleUploadingFile(file=${file}): fileReader → ${fileReader}`);

            fileReader.onload = (e) => {
                this.createView('crop', 'views/modals/image-crop', {contents: e.target.result})
                    .then(view => {
                        view.render();

                        let cropped = false;

                        this.listenToOnce(view, 'crop', dataUrl => {
                            cropped = true;

                            setTimeout(() => {
                                fetch(dataUrl)
                                    .then(result => result.blob())
                                    .then(blob => {
                                        resolve(
                                            new File([blob], 'avatar.jpg', {type: 'image/jpeg'})
                                        );
                                    });
                            }, 10);
                        });

						logger.info(`handleUploadingFile(file=${file}): API call took ${Date.now() - _start_handleUploadingFile} ms`);
                        this.listenToOnce(view, 'remove', () => {
                            if (!cropped) {
                                setTimeout(() => this.render(), 10);

                                reject();
                            }

                            this.clearView('crop');
                        });
                    });
            };

            fileReader.readAsDataURL(file);
        });
    }

    getValueForDisplay() {
		logger.debug('>>> Entering getValueForDisplay()');
        if (!this.isReadMode()) {
            return '';
        }

        const id = this.model.get(this.idName);
		logger.debug(`getValueForDisplay(): id → ${id}`);
        const userId = this.model.id;
		logger.debug(`getValueForDisplay(): userId → ${userId}`);

        let t = this.cacheTimestamp = this.cacheTimestamp || Date.now();
		logger.debug(`getValueForDisplay(): t → ${t}`);

        if (this.suspendCache) {
            t = Date.now();
        }

        const src = this.getBasePath() +
            '?entryPoint=avatar&size=' + this.previewSize + '&id=' + userId +
            '&t=' + t + '&attachmentId=' + (id || 'false');

        // noinspection HtmlRequiredAltAttribute,RequiredAttributes
        const $img = $('<img>')
            .attr('src', src)
            .attr('alt', this.labelText)
            .css({
                maxWidth: (this.imageSizes[this.previewSize] || {})[0],
                maxHeight: (this.imageSizes[this.previewSize] || {})[1],
            });

        if (!this.isDetailMode()) {
            if (this.getCache()) {
                t = this.getCache().get('app', 'timestamp');
            }

            const src = `${this.getBasePath()}?entryPoint=avatar&size=${this.previewSize}&id=${userId}&t=${t}`;
			logger.debug(`getValueForDisplay(): src → ${src}`);

            $img
                .attr('width', '16')
                .attr('src', src)
                .css('maxWidth', '16px');
        }

        if (!id) {
            return $img
                .get(0)
                .outerHTML;
        }

		logger.debug('<<< Exiting getValueForDisplay()');
        return $('<a>')
            .attr('data-id', id)
            .attr('data-action', 'showImagePreview')
            .attr('href', this.getBasePath() + '?entryPoint=image&id=' + id)
            .append($img)
            .get(0)
            .outerHTML;
    }
}

export default UserAvatarFieldView;
