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

/** @module collections/tree */

import Collection from 'collection';
const logger = console;

class TreeCollection extends Collection {

    /**
     * @type {string | null}
     */
    parentId

    /**
     * @type {string|null}
     */
    currentId = null

    /**
     * @type {string[]|null}
     */
    path

    /**
     * @type {string[]|null}
     */
    openPath

    /**
     * @internal
     * @type {string | null}
     */
    currentCategoryId

    /**
     * @internal
     * @type {string | null}
     */
    currentCategoryName

    /**
     * @return {TreeCollection}
     */
    createSeed() {
		logger.debug('>>> Entering createSeed()');
        const seed = new this.constructor();

		logger.debug(`createSeed(): seed → ${seed}`);
		logger.debug(`createSeed(): seed.model → ${seed.model}`);
		logger.debug(`createSeed(): seed.name → ${seed.name}`);
		logger.debug(`createSeed(): seed.entityType → ${seed.entityType}`);
		logger.debug(`createSeed(): seed.defs → ${seed.defs}`);
        seed.url = this.url;
		logger.debug(`createSeed(): seed.url → ${seed.url}`);
        seed.model = this.model;
        seed.name = this.name;
        seed.entityType = this.entityType;
        seed.defs = this.defs;

		logger.debug('<<< Exiting createSeed()');
        return seed;
    }

    prepareAttributes(response, options) {
		logger.debug(`>>> Entering prepareAttributes(response=${response},options=${options})`);
        if (Array.isArray(response)) {
            throw new Error("Bad response.");
        }

        const list = super.prepareAttributes(response, options);
		logger.debug(`prepareAttributes(response=${response},options=${options}): list → ${list}`);

        const seed = this.clone();
		logger.debug(`prepareAttributes(response=${response},options=${options}): seed → ${seed}`);

        seed.reset();

        this.path = response.path;
        this.openPath = response.openPath ?? null;
		logger.debug(`prepareAttributes(response=${response},options=${options}): this.path → ${this.path}`);

        /**
         * @type {{
         *     id: string,
         *     name: string,
         *     upperId?: string,
         *     upperName?: string,
         * }|null}
         */
        this.categoryData = response.data || null;
		logger.debug(`prepareAttributes(response=${response},options=${options}): this.openPath → ${this.openPath}`);
		logger.debug(`prepareAttributes(response=${response},options=${options}): this.categoryData → ${this.categoryData}`);

        const prepare = (list, depth) => {
			logger.debug(`>>> Entering prepare(list=${list},depth=${depth})`);
            list.forEach(data => {
                data.depth = depth;
				logger.debug(`prepareAttributes(response=${response},options=${options}): data.depth → ${data.depth}`);

				logger.debug(`prepare(list=${list},depth=${depth}): data.depth → ${data.depth}`);
                const childCollection = this.createSeed();

                childCollection.parentId = data.id;
				logger.debug(`prepareAttributes(response=${response},options=${options}): childCollection.parentId → ${childCollection.parentId}`);

				logger.debug(`prepare(list=${list},depth=${depth}): childCollection.parentId → ${childCollection.parentId}`);
                if (data.childList) {
                    if (data.childList.length) {
                        prepare(data.childList, depth + 1);

                        childCollection.set(data.childList);
                        data.childCollection = childCollection;
						logger.debug(`prepareAttributes(response=${response},options=${options}): data.childCollection → ${data.childCollection}`);

						logger.debug(`prepare(list=${list},depth=${depth}): data.childCollection → ${data.childCollection}`);
                        return;
                    }

                    data.childCollection = childCollection;

                    return;
                }

                if (data.childList === null) {
                    data.childCollection = null;

                    return;
                }

                data.childCollection = childCollection;
            });
			logger.debug(`<<< Exiting prepare(list=${list},depth=${depth})`);
        };

        prepare(list, 0);

		logger.debug(`<<< Exiting prepareAttributes(response=${response},options=${options})`);
        return list;
    }

    fetch(options) {
		logger.debug(`>>> Entering fetch(options=${options})`);
        options = options || {};
        options.data = options.data || {};
		const _start_fetch = Date.now();
		logger.debug(`fetch(options=${options}): options.data → ${options.data}`);

        if (this.parentId) {
            options.data.parentId = this.parentId;
        }

        if (this.currentId) {
            options.data.currentId = this.currentId;
        }

		logger.info(`fetch(options=${options}): API call took ${Date.now() - _start_fetch} ms`);
		logger.debug(`<<< Exiting fetch(options=${options})`);
        return super.fetch(options);
    }

    clone(options = {}) {
		logger.debug(`>>> Entering clone(options=${options})`);
        options = {...options};

        // Prevents recurring clone.
        options.withModels = false;
		logger.debug(`clone(options=${options}): options.withModels → ${options.withModels}`);

		logger.debug(`<<< Exiting clone(options=${options})`);
        return super.clone(options);
    }
}

export default TreeCollection;
