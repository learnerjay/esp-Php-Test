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

/** @module multi-collection */

import Collection from 'collection';
import _ from 'underscore';
const logger = console;

/**
 * A collection that can contain entities of different entity types.
 */
class MultiCollection extends Collection {

    /**
     * A model seed map.
     *
     * @public
     * @type {Object.<string, module:model>}
     */
    seeds = null

    /** @inheritDoc */
    prepareAttributes(response, options) {
		logger.debug(`>>> Entering prepareAttributes(response=${response},options=${options})`);
        if (Array.isArray(response)) {
            throw new Error("Bad response.");
        }

        this.total = response.total;

        if (!('list' in response)) {
			logger.debug(`prepareAttributes(response=${response},options=${options}): this.total → ${this.total}`);
            throw new Error("No 'list' in response.");
        }

        /** @type {({_scope?: string} & Object.<string, *>)[]} */
        const list = response.list;

		logger.debug(`<<< Exiting prepareAttributes(response=${response},options=${options})`);
        return list.map(attributes => {
            const entityType = attributes._scope;

            if (!entityType) {
                throw new Error("No '_scope' attribute.");
            }

            attributes = _.clone(attributes);
            delete attributes['_scope'];

            const model = this.seeds[entityType].clone();
			logger.debug(`prepareAttributes(response=${response},options=${options}): model → ${model}`);

            model.set(attributes);

            return model;
        });
    }

    /** @inheritDoc */
    clone(options) {
		logger.debug(`>>> Entering clone(options=${options})`);
        const collection = super.clone(options);
        collection.seeds = this.seeds;
		logger.debug(`clone(options=${options}): collection → ${collection}`);
		logger.debug(`clone(options=${options}): collection.seeds → ${collection.seeds}`);

		logger.debug(`<<< Exiting clone(options=${options})`);
        return collection;
    }
}

// noinspection JSUnusedGlobalSymbols
export default MultiCollection;
