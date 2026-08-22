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
import Model from 'model';
const logger = console;

class ExportModalView extends ModalView {

    cssName = 'export-modal'
    className = 'dialog dialog-record'
    template = 'export/modals/export'

    shortcutKeys = {
        'Control+Enter': 'export'
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.buttonList = [
            {
                name: 'export',
                label: 'Export',
                style: 'danger',
                title: 'Ctrl+Enter',
            },
            {
                name: 'cancel',
                label: 'Cancel',
            }
        ];

		logger.debug(`setup(): this.buttonList → ${this.buttonList}`);
        this.model = new Model();
        this.model.name = 'Export';

        this.scope = this.options.scope;

		logger.debug(`setup(): this.scope → ${this.scope}`);
        if (this.options.fieldList) {
            const fieldList = this.options.fieldList
                .filter(field => {
                    /** @type {Record} */
                    const defs = this.getMetadata().get(`entityDefs.${this.scope}.fields.${field}`) || {};
					logger.debug(`setup(): defs → ${defs}`);

                    return !defs.exportDisabled && !defs.utility;
                });

            this.model.set('fieldList', fieldList);
            this.model.set('exportAllFields', false);
        } else {
            this.model.set('exportAllFields', true);
        }

        const formatList =
            this.getMetadata().get(['scopes', this.scope, 'exportFormatList']) ||
            this.getMetadata().get('app.export.formatList');

		logger.debug('<<< Exiting setup()');
        this.model.set('format', formatList[0]);

        this.createView('record', 'views/export/record/record', {
            scope: this.scope,
            model: this.model,
            selector: '.record',
            formatList: formatList,
        });
    }

    /**
     * @return {import('views/record/edit').default}
     */
    getRecordView() {
		logger.debug('>>> Entering getRecordView()');
		logger.debug('<<< Exiting getRecordView()');
        return this.getView('record');
    }

    // noinspection JSUnusedGlobalSymbols
    actionExport() {
		logger.debug('>>> Entering actionExport()');
        const recordView = this.getRecordView();

		const _start_actionExport = Date.now();
		logger.debug(`actionExport(): recordView → ${recordView}`);
        const data = recordView.fetch();

		logger.debug(`actionExport(): data → ${data}`);
        this.model.set(data);

        if (recordView.validate()) {
            return;
        }

        const returnData = {
            exportAllFields: data.exportAllFields,
            format: data.format,
        };

        if (!data.exportAllFields) {
            const attributeList = [];

            data.fieldList.forEach(item => {
                if (item === 'id') {
                    attributeList.push('id');

                    return;
                }

                const type = this.getMetadata().get(['entityDefs', this.scope, 'fields', item, 'type']);
				logger.debug(`actionExport(): type → ${type}`);

                if (type) {
                    this.getFieldManager().getAttributeList(type, item)
                        .forEach(attribute => {
                            attributeList.push(attribute);
                        });
                }

                if (~item.indexOf('_')) {
                    attributeList.push(item);
                }
            });

            returnData.attributeList = attributeList;
			logger.debug(`actionExport(): returnData.attributeList → ${returnData.attributeList}`);
            returnData.fieldList = data.fieldList;
			logger.debug(`actionExport(): returnData.fieldList → ${returnData.fieldList}`);
        }

        returnData.params = {};
		logger.debug(`actionExport(): returnData.params → ${returnData.params}`);

        recordView.getFormatParamList(data.format).forEach(param => {
            const name = recordView.modifyParamName(data.format, param);

            const fieldView = recordView.getFieldView(name);
			logger.debug(`actionExport(): fieldView → ${fieldView}`);

            if (!fieldView || fieldView.disabled) {
				logger.info(`actionExport(): API call took ${Date.now() - _start_actionExport} ms`);
                return;
            }

            this.getFieldManager()
                .getActualAttributeList(fieldView.type, param)
                .forEach(subParam => {
                    const name = recordView.modifyParamName(data.format, subParam);

                    returnData.params[subParam] = data[name];
                });
        });

        this.trigger('proceed', returnData);
        this.close();
		logger.debug('<<< Exiting actionExport()');
    }
}

export default ExportModalView;
