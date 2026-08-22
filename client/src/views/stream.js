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

import View from 'view';
const logger = console;

class StreamView extends View {

    template = 'stream'
    filterList = ['all', 'posts', 'updates']
    filter = false

    events = {
        /** @this StreamView */
        'click button[data-action="refresh"]': function () {
			logger.debug('>>> Entering function()');
            this.actionRefresh();
			logger.debug('<<< Exiting function()');
        },
        /** @this StreamView */
        'click button[data-action="selectFilter"]': function (e) {
            const data = $(e.currentTarget).data();

            this.actionSelectFilter(data);
        },
    }

    data() {
		logger.debug('>>> Entering data()');
        let filter = this.filter;

		logger.debug(`data(): filter → ${filter}`);
        if (filter === false) {
            filter = 'all';
        }

        const hasGlobalStreamAccess = this.getAcl().checkScope('GlobalStream');

		logger.debug('<<< Exiting data()');
        return {
            displayTitle: this.options.displayTitle,
            filterList: this.filterList,
            filter: filter,
            hasMenu: hasGlobalStreamAccess,
            hasGlobalStreamAccess: hasGlobalStreamAccess,
        };
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.filter = this.options.filter || this.filter;

        this.addActionHandler('createPost', () => this.actionCreatePost());
		logger.debug(`setup(): this.filter → ${this.filter}`);
        this.addHandler('keydown.stream', '', /** KeyboardEvent */event => this.onKeyDown(event));
        this.addActionHandler('fullRefresh', () => this.actionFullRefresh());
		logger.debug('<<< Exiting setup()');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        Espo.Ui.notifyWait();

        this.getCollectionFactory().create('Note', collection => {
            this.collection = collection;
            collection.url = 'Stream';
			logger.debug(`afterRender(): this.collection → ${this.collection}`);
			logger.debug(`afterRender(): collection.url → ${collection.url}`);

            this.setFilter(this.filter);

            collection.fetch().then(() => {
				const _start_afterRender = Date.now();
                this.createView('list', 'views/stream/record/list', {
                    selector: '.list-container',
                    collection: collection,
                    isUserStream: true,
                }, view => {
                    view.notify(false);

                    view.render()
                        .then(view => {
							logger.info(`afterRender(): API call took ${Date.now() - _start_afterRender} ms`);
                            view.$el.find('> .list > .list-group');
                        });
                });
            });
        });

        this.element.querySelector('.button-container').focus({preventScroll: true});
		logger.debug('<<< Exiting afterRender()');
    }

    /**
     * @return {module:views/stream/record/list}
     */
    getRecordView() {
		logger.debug('>>> Entering getRecordView()');
		logger.debug('<<< Exiting getRecordView()');
        return this.getView('list');
    }

    async actionSelectFilter(data) {
		logger.debug(`>>> Entering actionSelectFilter(data=${data})`);
        const name = data.name;
        const filter = name;
		logger.debug(`actionSelectFilter(data=${data}): filter → ${filter}`);
		logger.debug(`actionSelectFilter(data=${data}): name → ${name}`);

        let internalFilter = name;

        if (filter === 'all') {
            internalFilter = false;
        }

        this.filter = internalFilter;
        this.setFilter(this.filter);
		logger.debug(`actionSelectFilter(data=${data}): this.filter → ${this.filter}`);

        this.filterList.forEach(item => {
            const $el = this.$el.find('.button-container button[data-action="selectFilter"][data-name="' + item + '"]');

            if (item === filter) {
                $el.addClass('active');
            } else {
                $el.removeClass('active');
            }
        });

        let url = '#Stream';
		logger.debug(`actionSelectFilter(data=${data}): url → ${url}`);

        if (this.filter) {
            url += '/' + filter;
        }

        this.getRouter().navigate(url);

        Espo.Ui.notifyWait();

        this.getRecordView().element.innerHTML = '';

        this.collection.abortLastFetch();
        this.collection.reset();

        try {
            await this.collection.fetch()
        } catch (e) {
			const _startApi_actionSelectFilter = Date.now();
			logger.info(`actionSelectFilter(data=${data}): API call took ${Date.now() - _startApi_actionSelectFilter} ms`);

			logger.error(`Exception in actionSelectFilter(data=${data}): ${e.message}`, e);
            return;
        }

        Espo.Ui.notify(false);
		logger.debug(`<<< Exiting actionSelectFilter(data=${data})`);
    }

    setFilter(filter) {
		logger.debug(`>>> Entering setFilter(filter=${filter})`);
        this.collection.data.filter = null;

        if (filter) {
            this.collection.data.filter = filter;
        }

        this.collection.offset = 0;
        this.collection.maxSize = this.getConfig().get('recordsPerPage') || this.collection.maxSize;
		logger.debug(`<<< Exiting setFilter(filter=${filter})`);
    }

    actionCreatePost() {
		logger.debug('>>> Entering actionCreatePost()');
        this.createView('dialog', 'views/stream/modals/create-post', {}, view => {
            view.render();

            this.listenToOnce(view, 'after:save', () => {
                view.close();

                this.getRecordView().showNewRecords();
            });
        });
    }

    actionRefresh() {
		logger.debug('>>> Entering actionRefresh()');
        if (!this.getRecordView()) {
            return;
        }

        const iconEl = this.element.querySelector('button[data-action="refresh"] .icon');
		logger.debug(`actionRefresh(): iconEl → ${iconEl}`);

        if (iconEl) {
            iconEl.classList.add('animation-spin-fast');

            setTimeout(() => iconEl.classList.remove('animation-spin-fast'), 500);
        }

        Espo.Ui.notifyWait();

        this.getRecordView().showNewRecords()
            .then(() => Espo.Ui.notify(false));
			logger.debug('<<< Exiting actionRefresh()');
    }

    /**
     * @private
     * @param {KeyboardEvent} event
     */
    onKeyDown(event) {
        const key = Espo.Utils.getKeyFromKeyEvent(event);

        if (key === 'Control+Space') {
            event.stopPropagation();
            event.preventDefault();

            this.actionCreatePost();
        }
    }

    /**
     * @private
     */
    async actionFullRefresh() {
		logger.debug('>>> Entering actionFullRefresh()');
        Espo.Ui.notifyWait();

		const _start_actionFullRefresh = Date.now();
        await this.collection.fetch();

		logger.info(`actionFullRefresh(): API call took ${Date.now() - _start_actionFullRefresh} ms`);
        Espo.Ui.notify();
		logger.debug('<<< Exiting actionFullRefresh()');
    }
}

export default StreamView;
