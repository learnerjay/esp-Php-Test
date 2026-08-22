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

import RecordController from 'controllers/record';
import TreeCollection from 'collections/tree';
const logger = console;

class RecordTreeController extends RecordController {

    defaultAction = 'listTree'

    beforeView(options) {
		logger.debug(`>>> Entering beforeView(options=${options})`);
        super.beforeView(options);

        options = options || {};

        if (options.model) {
            options.model.unset('childCollection');
            options.model.unset('childList');
			logger.debug(`<<< Exiting beforeView(options=${options})`);
        }
    }

    // noinspection JSUnusedGlobalSymbols
    beforeListTree() {
		logger.debug('>>> Entering beforeListTree()');
        this.handleCheckAccess('read');
		logger.debug('<<< Exiting beforeListTree()');
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     *
     * @param {{
     *     currentId?: string,
     *     isReturn?: boolean,
     * }} options
     */
    async actionListTree(options) {
		logger.debug(`>>> Entering actionListTree(options=${options})`);
        const currentId = options.currentId;

        const collection = await this.getCollection();
		logger.debug(`actionListTree(options=${options}): collection → ${collection}`);

        if (!(collection instanceof TreeCollection)) {
            throw new Error("Wrong collection.");
        }

        collection.url = `${collection.entityType}/action/listTree`;
		logger.debug(`actionListTree(options=${options}): collection.url → ${collection.url}`);
        collection.currentId = currentId ?? null;
		logger.debug(`actionListTree(options=${options}): collection.currentId → ${collection.currentId}`);

		logger.debug(`<<< Exiting actionListTree(options=${options})`);
        const isReturn = options.isReturn || this.getRouter().backProcessed;

        this.main(this.getViewName('listTree'), {
            scope: this.name,
            collection: collection,
        }, undefined, {key: 'listTree', useStored: isReturn});
    }

    async create(options = {}) {
		logger.debug(`>>> Entering create(options=${options})`);
        if (options.parentId) {
            options.attributes ??= {};

            options.attributes.parentId = options.parentId;
            options.attributes.parentName = options.parentName;

            delete options.parentId;
            delete options.parentName;
        }

		logger.debug(`<<< Exiting create(options=${options})`);
        return super.create(options);
    }
}

export default RecordTreeController;
