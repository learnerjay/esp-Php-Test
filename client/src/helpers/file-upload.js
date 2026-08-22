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

/** @module helpers/file-upload */

import {inject} from 'di';
import Settings from 'models/settings';
const logger = console;

/**
 * A file-upload helper.
 */
class FileUploadExport {

    /**
     * @private
     * @type {Settings}
     */
    @inject(Settings)
    config

    /**
     * @typedef {Object} module:helpers/file-upload~Options
     *
     * @property {function(number):void} [afterChunkUpload] After every chunk is uploaded.
     * @property {function(module:model):void} [afterAttachmentSave] After an attachment is saved.
     * @property {{isCanceled?: boolean}} [mediator] A mediator.
     */

    /**
     * Upload.
     *
     * @param {File} file A file.
     * @param {module:model} attachment An attachment model.
     * @param {module:helpers/file-upload~Options} [options] Options.
     * @returns {Promise}
     */
    upload(file, attachment, options) {
		logger.debug(`>>> Entering upload(file=${file},attachment=${attachment},options=${options})`);
        options = options || {};

        options.afterChunkUpload = options.afterChunkUpload || (() => {});
        options.afterAttachmentSave = options.afterAttachmentSave || (() => {});
        options.mediator = options.mediator || {};
		logger.debug(`upload(file=${file},attachment=${attachment},options=${options}): options.mediator → ${options.mediator}`);

        attachment.set('name', file.name);
        attachment.set('type', file.type || 'text/plain');
        attachment.set('size', file.size);

        if (this._useChunks(file)) {
            return this._uploadByChunks(file, attachment, options);
        }

        return new Promise((resolve, reject) => {
            const fileReader = new FileReader();
			logger.debug(`upload(file=${file},attachment=${attachment},options=${options}): fileReader → ${fileReader}`);

            fileReader.onload = (e) => {
                attachment.set('file', e.target.result);

                attachment.save({}, {timeout: 0})
                    .then(() => resolve())
                    .catch(() => reject());
            };

			logger.error(`Exception in upload(file=${file},attachment=${attachment},options=${options}): (no error binding)`);
            fileReader.readAsDataURL(file);
        });
		logger.debug(`<<< Exiting upload(file=${file},attachment=${attachment},options=${options})`);
    }

    /**
     * @private
     */
    _uploadByChunks(file, attachment, options) {
		logger.debug(`>>> Entering _uploadByChunks(file=${file},attachment=${attachment},options=${options})`);
		logger.debug(`<<< Exiting _uploadByChunks(file=${file},attachment=${attachment},options=${options})`);
        return new Promise((resolve, reject) => {
            attachment.set('isBeingUploaded', true);

            attachment
                .save()
                .then(() => {
                    options.afterAttachmentSave(attachment);

                    return this._uploadChunks(
                        file,
                        attachment,
                        resolve,
                        reject,
                        options
                    );
                })
                .catch(() => reject());
        });
		logger.error(`Exception in _uploadByChunks(file=${file},attachment=${attachment},options=${options}): (no error binding)`);
    }

    /**
     * @private
     */
    _uploadChunks(file, attachment, resolve, reject, options, start) {
		logger.debug(`>>> Entering _uploadChunks(file=${file},attachment=${attachment},resolve=${resolve},reject=${reject},options=${options},start=${start})`);
        start = start || 0;
        let end = start + this._getChunkSize() + 1;

        if (end > file.size) {
            end = file.size;
        }

        if (options.mediator.isCanceled) {
            reject();

            return;
        }

        const blob = file.slice(start, end);
		logger.debug(`_uploadChunks(file=${file},attachment=${attachment},resolve=${resolve},reject=${reject},options=${options},start=${start}): blob → ${blob}`);

        const fileReader = new FileReader();
		logger.debug(`_uploadChunks(file=${file},attachment=${attachment},resolve=${resolve},reject=${reject},options=${options},start=${start}): fileReader → ${fileReader}`);

        fileReader.onloadend = (e) => {
            if (e.target.readyState !== FileReader.DONE) {
                return;
            }

            Espo.Ajax
                .postRequest('Attachment/chunk/' + attachment.id, e.target.result, {
                    headers: {
                        contentType: 'multipart/form-data',
                    }
                })
                .then(() => {
                    options.afterChunkUpload(end);

                    if (end === file.size) {
                        resolve();

                        return;
                    }

                    this._uploadChunks(
                        file,
                        attachment,
                        resolve,
                        reject,
                        options,
                        end
                    );
                })
                .catch(() => reject());
        };

		logger.error(`Exception in _uploadChunks(file=${file},attachment=${attachment},resolve=${resolve},reject=${reject},options=${options},start=${start}): (no error binding)`);
        fileReader.readAsDataURL(blob);
		logger.debug(`<<< Exiting _uploadChunks(file=${file},attachment=${attachment},resolve=${resolve},reject=${reject},options=${options},start=${start})`);
    }

    /**
     * @private
     */
    _useChunks(file) {
		logger.debug(`>>> Entering _useChunks(file=${file})`);
        const chunkSize = this._getChunkSize();

		logger.debug(`_useChunks(file=${file}): chunkSize → ${chunkSize}`);
        if (!chunkSize) {
            return false;
        }

        if (file.size > chunkSize) {
		logger.debug(`<<< Exiting _useChunks(file=${file})`);
            return true;
        }

        return false;
    }

    /**
     * @private
     */
    _getChunkSize() {
		logger.debug('>>> Entering _getChunkSize()');
		logger.debug('<<< Exiting _getChunkSize()');
        return (this.config.get('attachmentUploadChunkSize') || 0) * 1024 * 1024;
    }
}

export default FileUploadExport;
