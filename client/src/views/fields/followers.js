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

class FollowersFieldView extends LinkMultipleFieldView {

    foreignScope = 'User'
    portionSize = 6
    linkClass = 'text-default'

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.addActionHandler('showMoreFollowers', (e, target) => {
            this.showMoreFollowers();

            $(target).remove();
        });

        this.portionSize = this.getConfig().get('recordFollowersLoadLimit') || this.portionSize;

        this.limit = this.portionSize;

		logger.debug(`setup(): this.limit → ${this.limit}`);
        this.listenTo(this.model, 'change:isFollowed', () => {
            const idList = this.model.get(this.idsName) || [];
			logger.debug(`setup(): idList → ${idList}`);

            if (this.model.get('isFollowed')) {
                if (!idList.includes(this.getUser().id)) {
                    idList.unshift(this.getUser().id);

                    const nameMap = this.model.get(this.nameHashName) || {};
					logger.debug(`setup(): nameMap → ${nameMap}`);

                    nameMap[this.getUser().id] = this.getUser().get('name');

                    this.model.trigger('change:' + this.idsName);

                    this.reRender();
                }

                return;
            }

            const index = idList.indexOf(this.getUser().id);

            if (~index) {
                idList.splice(index, 1);

                this.model.trigger('change:' + this.idsName);

                this.reRender();
				logger.debug('<<< Exiting setup()');
            }
        });
    }

    /*reloadFollowers() {
		logger.debug('>>> Entering reloadFollowers()');
        this.getCollectionFactory().create('User', collection => {
            collection.url = this.model.entityType + '/' + this.model.id + '/followers';
			logger.debug(`reloadFollowers(): collection.url → ${collection.url}`);
			logger.debug(`reloadFollowers(): collection.maxSize → ${collection.maxSize}`);
            collection.offset = 0;
			logger.debug(`reloadFollowers(): collection.offset → ${collection.offset}`);
            collection.maxSize = this.limit;

            this.listenToOnce(collection, 'sync', () => {
                let idList = [];
                let nameMap = {};

                collection.forEach(user => {
                    idList.push(user.id);
                    nameMap[user.id] = user.get('name');
                });

                this.model.set(this.idsName, idList);
                this.model.set(this.nameHashName, nameMap);

                this.reRender();
            });

            collection.fetch();
        });
		const _start_reloadFollowers = Date.now();
    }*/

    showMoreFollowers() {
		logger.debug('>>> Entering showMoreFollowers()');
        this.getCollectionFactory().create('User', collection => {
            collection.url = this.model.entityType + '/' + this.model.id + '/followers';
			logger.debug(`showMoreFollowers(): collection.url → ${collection.url}`);
			logger.debug(`showMoreFollowers(): collection.maxSize → ${collection.maxSize}`);
            collection.offset = this.ids.length || 0;
			logger.debug(`showMoreFollowers(): collection.offset → ${collection.offset}`);
            collection.maxSize = this.portionSize;
            collection.data.select = ['id', 'name'].join(',');
            collection.orderBy = null;
			logger.debug(`showMoreFollowers(): collection.orderBy → ${collection.orderBy}`);
            collection.order = null;
			logger.debug(`showMoreFollowers(): collection.order → ${collection.order}`);

            this.listenToOnce(collection, 'sync', () => {
                const idList = this.model.get(this.idsName) || [];
                const nameMap = this.model.get(this.nameHashName) || {};

                collection.forEach(user => {
                    idList.push(user.id);
                    nameMap[user.id] = user.get('name');
                });

                this.limit += this.portionSize;

                this.model.trigger('change:' + this.idsName);

                this.reRender();
            });

            collection.fetch();
        });
		const _start_showMoreFollowers = Date.now();
    }

    getValueForDisplay() {
		logger.debug('>>> Entering getValueForDisplay()');
        if (this.mode === this.MODE_DETAIL || this.mode === this.MODE_LIST) {
            const list = [];

            this.ids.forEach(id => {
                list.push(this.getDetailLinkHtml(id));
            });

            let str = null;
			logger.debug(`getValueForDisplay(): str → ${str}`);

            if (list.length) {
                str = '' + list.join(', ') + '';
            }

            if (list.length >= this.limit) {
                str += ', <a role="button" data-action="showMoreFollowers">...</a>';
            }

			logger.debug('<<< Exiting getValueForDisplay()');
            return str;
        }
    }
}

export default FollowersFieldView;
