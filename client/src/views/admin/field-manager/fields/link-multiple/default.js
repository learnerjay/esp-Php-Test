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

import LinkMultipleFieldView from 'views/fields/link-multiple';
const logger = console;

export default class extends LinkMultipleFieldView {

    data() {
		logger.debug('>>> Entering data()');
        const defaultAttributes = this.model.get('defaultAttributes') || {};

		logger.debug(`data(): defaultAttributes → ${defaultAttributes}`);
        const nameHash = defaultAttributes[this.options.field + 'Names'] || {};
        const idValues = defaultAttributes[this.options.field + 'Ids'] || [];
		logger.debug(`data(): idValues → ${idValues}`);

        const data = super.data();

        data.nameHash = nameHash;
		logger.debug(`data(): data.nameHash → ${data.nameHash}`);
        data.idValues = idValues;

		logger.debug(`data(): data.idValues → ${data.idValues}`);
        return data;
    }

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        const entityType = this.options.scope;
        const field = this.options.field;

        this.foreignScope = this.getMetadata().get(['entityDefs', entityType, 'links', field, 'entity']) ??
            this.getMetadata().get(`entityDefs.${entityType}.fields.${field}.entity`);
			logger.debug('<<< Exiting setup()');
    }

    fetch() {
		logger.debug('>>> Entering fetch()');
        const data = super.fetch();

		const _start_fetch = Date.now();
        let defaultAttributes = {};

        defaultAttributes[this.options.field + 'Ids'] = data[this.idsName];
        defaultAttributes[this.options.field + 'Names'] = data[this.nameHashName];

        if (data[this.idsName] === null || data[this.idsName].length === 0) {
            defaultAttributes = null;
        }

		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
        return {
            defaultAttributes: defaultAttributes,
        };
    }

    copyValuesFromModel() {
		logger.debug('>>> Entering copyValuesFromModel()');
        const defaultAttributes = this.model.get('defaultAttributes') || {};

		logger.debug(`copyValuesFromModel(): defaultAttributes → ${defaultAttributes}`);
        const idValues = defaultAttributes[this.options.field + 'Ids'] || [];
		logger.debug(`copyValuesFromModel(): idValues → ${idValues}`);
        const nameHash = defaultAttributes[this.options.field + 'Names'] || {};

        this.ids = idValues;
        this.nameHash = nameHash;
		logger.debug(`copyValuesFromModel(): this.nameHash → ${this.nameHash}`);
    }
}
