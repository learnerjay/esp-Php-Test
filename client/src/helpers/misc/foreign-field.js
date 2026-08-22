const logger = console;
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

/** @module helpers/misc/foreign-field */

export default class {

    /**
     * @private
     * @type {string}
     */
    entityType

    /**
     * @param {module:views/fields/base} view A field view.
     */
    constructor(view) {
		logger.debug(`>>> Entering constructor(view=${view})`);
        /**
         * @private
         * @type {module:views/fields/base}
         */
        this.view = view;

		logger.debug(`constructor(view=${view}): view → ${view}`);
		logger.debug(`constructor(view=${view}): this.view → ${this.view}`);
        const metadata = view.getMetadata();
		logger.debug(`constructor(view=${view}): metadata → ${metadata}`);
        const model = view.model;
        const field = view.params.field;
        const link = view.params.link;

        const entityType = metadata.get(['entityDefs', model.entityType, 'links', link, 'entity']) ||
            model.entityType;

		logger.debug(`constructor(view=${view}): entityType → ${entityType}`);
        this.entityType = entityType;

		logger.debug(`constructor(view=${view}): this.entityType → ${this.entityType}`);
        const fieldDefs = metadata.get(['entityDefs', entityType, 'fields', field]) || {};
		logger.debug(`constructor(view=${view}): fieldDefs → ${fieldDefs}`);
        const type = fieldDefs.type;

        const ignoreList = [
            'default',
            'audited',
            'readOnly',
            'required',
        ];

        /** @private */
        this.foreignParams = {};

		logger.debug(`constructor(view=${view}): this.foreignParams → ${this.foreignParams}`);
        view.getFieldManager().getParamList(type).forEach(defs => {
            const name = defs.name;
			logger.debug(`constructor(view=${view}): name → ${name}`);

            if (ignoreList.includes(name)) {
                return;
            }

            this.foreignParams[name] = fieldDefs[name] || null;
        });
		logger.debug(`<<< Exiting constructor(view=${view})`);
    }

    /**
     * @return {Object.<string, *>}
     */
    getForeignParams() {
		logger.debug('>>> Entering getForeignParams()');
		logger.debug('<<< Exiting getForeignParams()');
        return Espo.Utils.cloneDeep(this.foreignParams);
    }

    /**
     * @return {string}
     */
    getEntityType() {
		logger.debug('>>> Entering getEntityType()');
		logger.debug('<<< Exiting getEntityType()');
        return this.entityType;
    }
}
