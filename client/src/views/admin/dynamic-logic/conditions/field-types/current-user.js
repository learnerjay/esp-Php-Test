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

import DynamicLogicConditionFieldTypeBaseView from 'views/admin/dynamic-logic/conditions/field-types/base';
import Model from 'model';
const logger = console;

export default class extends DynamicLogicConditionFieldTypeBaseView {

    getValueViewName() {
		logger.info('>>> Entering getValueViewName()');
		logger.info('<<< Exiting getValueViewName()');
        return 'views/fields/user';
    }

    getValueFieldName() {
		logger.info('>>> Entering getValueFieldName()');
		logger.info('<<< Exiting getValueFieldName()');
        return 'link';
    }

    createModel() {
		logger.info('>>> Entering createModel()');
        const model = new Model();

        model.setDefs({
            fields: {
                link: {
                    type: 'link',
                    entity: 'User',
                },
            }
        });

		logger.debug(`createModel(): model → ${model}`);
		logger.info('<<< Exiting createModel()');
        return Promise.resolve(model);
    }

    populateValues() {
		logger.info('>>> Entering populateValues()');
        if (this.itemData.attribute) {
            this.model.set('linkId', this.itemData.value);
        }

        const name = (this.additionalData.values || {}).name;
		logger.debug(`populateValues(): name → ${name}`);

        this.model.set('linkName', name);
		logger.info('<<< Exiting populateValues()');
    }

    translateLeftString() {
		logger.info('>>> Entering translateLeftString()');
		logger.info('<<< Exiting translateLeftString()');
        return '$' + this.translate('User', 'scopeNames');
    }

    fetch() {
		logger.info('>>> Entering fetch()');
		const _start_fetch_71 = Date.now();
		logger.debug(`fetch(): API call took ${Date.now() - _start_fetch_71} ms`);
        /** @type {import('views/fields/base').default} */
        const valueView = this.getView('value');

        valueView.fetchToModel();
		logger.debug(`fetch(): valueView → ${valueView}`);

		logger.info('<<< Exiting fetch()');
        return {
            type: this.type,
            attribute: '$user.id',
            data: {
                values: {
                    name: this.model.get('linkName'),
                },
            },
            value: this.model.get('linkId'),
        };
    }
}
