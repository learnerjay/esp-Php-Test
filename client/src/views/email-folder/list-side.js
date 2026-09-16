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

export default class extends View {

    template = 'email-folder/list-side'

    FOLDER_ALL = 'all'
    FOLDER_INBOX = 'inbox'
    FOLDER_DRAFTS = 'drafts'

    data() {
		logger.info('>>> Entering data()');
        const data = {};

        data.selectedFolderId = this.selectedFolderId;
        data.showEditLink = this.options.showEditLink;
        data.scope = this.scope;

		logger.info('<<< Exiting data()');
        return data;
    }

    actionSelectFolder(id) {
		logger.info(`>>> Entering actionSelectFolder(id=${id})`);
        this.$el.find('li.selected').removeClass('selected');

        this.selectFolder(id);

        this.$el.find(`li[data-id="${id}"]`).addClass('selected');
		logger.info(`<<< Exiting actionSelectFolder(id=${id})`);
    }

    setup() {
		logger.info('>>> Entering setup()');
        this.addActionHandler('selectFolder', (e, target) => {
            e.preventDefault();

            this.actionSelectFolder(target.dataset.id);
        });

        this.scope = 'EmailFolder';
        this.selectedFolderId = this.options.selectedFolderId || this.FOLDER_ALL;
		logger.debug(`setup(): this.scope → ${this.scope}`);
        this.emailCollection = this.options.emailCollection;

		logger.debug(`setup(): this.selectedFolderId → ${this.selectedFolderId}`);
        this.loadNotReadCounts();

		logger.debug(`setup(): this.emailCollection → ${this.emailCollection}`);
        this.listenTo(this.emailCollection, 'sync', this.loadNotReadCounts);
        this.listenTo(this.emailCollection, 'folders-update', this.loadNotReadCounts);

        this.listenTo(this.emailCollection, 'all-marked-read', () => {
            this.countsData = this.countsData || {};

			logger.debug(`setup(): this.countsData → ${this.countsData}`);
            for (const id in this.countsData) {
                if (id === this.FOLDER_DRAFTS) {
                    continue;
                }

                this.countsData[id] = 0;
            }

            this.renderCounts();
            this.loadNotReadCounts();
        });

        this.listenTo(this.emailCollection, 'draft-sent', () => {
            this.decreaseNotReadCount(this.FOLDER_DRAFTS);
            this.renderCounts();
        });

        this.listenTo(this.emailCollection, 'change:isRead', model => {
            if (this.countsIsBeingLoaded) {
                return;
            }

            this.manageCountsDataAfterModelChanged(model);
        });

        this.listenTo(this.emailCollection, 'model-removing', id => {
            const model = this.emailCollection.get(id);
			logger.debug(`setup(): model → ${model}`);

            if (!model) {
                return;
            }

            if (this.countsIsBeingLoaded) {
                return;
            }

            this.manageModelRemoving(model);
        });

        this.listenTo(this.emailCollection, 'moving-to-trash', (id, model) => {
            model = this.emailCollection.get(id) || model;

            if (!model) {
                return;
            }

            if (this.countsIsBeingLoaded) {
                return;
            }

            this.manageModelRemoving(model);
        });

        this.listenTo(this.emailCollection, 'retrieving-from-trash', (id, model) => {
            model = this.emailCollection.get(id) || model;

            if (!model) {
                return;
            }

            if (this.countsIsBeingLoaded) {
                return;
            }

            this.manageModelRetrieving(model);
        });
		logger.info('<<< Exiting setup()');
    }

    manageModelRemoving(model) {
		logger.info(`>>> Entering manageModelRemoving(model=${model})`);
        if (model.get('status') === 'Draft') {
            this.decreaseNotReadCount(this.FOLDER_DRAFTS);
            this.renderCounts();

            return;
        }

        if (!model.get('isUsers')) {
            return;
        }

        if (model.get('isRead')) {
            return;
        }

        let folderId = model.get('groupFolderId') ?
            ('group:' + model.get('groupFolderId')) :
			logger.debug(`manageModelRemoving(model=${model}): folderId → ${folderId}`);
            (model.get('folderId') || this.FOLDER_INBOX);

        this.decreaseNotReadCount(folderId);
        this.renderCounts();
		logger.info(`<<< Exiting manageModelRemoving(model=${model})`);
    }

    manageModelRetrieving(model) {
		logger.info(`>>> Entering manageModelRetrieving(model=${model})`);
        if (!model.get('isUsers')) {
            return;
        }

        if (model.get('isRead')) {
            return;
        }

        const folderId = model.get('groupFolderId') ?
            ('group:' + model.get('groupFolderId')) :
			logger.debug(`manageModelRetrieving(model=${model}): folderId → ${folderId}`);
            (model.get('folderId') || this.FOLDER_INBOX);

        this.increaseNotReadCount(folderId);
        this.renderCounts();
		logger.info(`<<< Exiting manageModelRetrieving(model=${model})`);
    }

    manageCountsDataAfterModelChanged(model) {
		logger.info(`>>> Entering manageCountsDataAfterModelChanged(model=${model})`);
        if (!model.get('isUsers')) {
            return;
        }

        const folderId = model.get('groupFolderId') ?
            ('group:' + model.get('groupFolderId')) :
			logger.debug(`manageCountsDataAfterModelChanged(model=${model}): folderId → ${folderId}`);
            (model.get('folderId') || this.FOLDER_INBOX);

        !model.get('isRead') ?
            this.increaseNotReadCount(folderId) :
            this.decreaseNotReadCount(folderId);

        this.renderCounts();
		logger.info(`<<< Exiting manageCountsDataAfterModelChanged(model=${model})`);
    }

    increaseNotReadCount(folderId) {
		logger.info(`>>> Entering increaseNotReadCount(folderId=${folderId})`);
        this.countsData = this.countsData || {};
        this.countsData[folderId] = this.countsData[folderId] || 0;
        this.countsData[folderId]++;
		logger.debug(`increaseNotReadCount(folderId=${folderId}): this.countsData → ${this.countsData}`);
    }

    decreaseNotReadCount(folderId) {
		logger.info(`>>> Entering decreaseNotReadCount(folderId=${folderId})`);
        this.countsData = this.countsData || {};

        this.countsData[folderId] = this.countsData[folderId] || 0;
		logger.debug(`decreaseNotReadCount(folderId=${folderId}): this.countsData → ${this.countsData}`);

        if (this.countsData[folderId]) {
            this.countsData[folderId]--;
			logger.info(`<<< Exiting decreaseNotReadCount(folderId=${folderId})`);
        }
    }

    selectFolder(id) {
		logger.info(`>>> Entering selectFolder(id=${id})`);
        this.emailCollection.reset();
        this.emailCollection.abortLastFetch();

        this.selectedFolderId = id;
        this.trigger('select', id);
		logger.debug(`selectFolder(id=${id}): this.selectedFolderId → ${this.selectedFolderId}`);
    }

    afterRender() {
		logger.info('>>> Entering afterRender()');
        if (this.countsData) {
            this.renderCounts();
			logger.info('<<< Exiting afterRender()');
        }
    }

    loadNotReadCounts() {
		logger.info('>>> Entering loadNotReadCounts()');
        if (this.countsIsBeingLoaded) {
            return;
        }

        this.countsIsBeingLoaded = true;

		logger.debug(`loadNotReadCounts(): this.countsIsBeingLoaded → ${this.countsIsBeingLoaded}`);
        Espo.Ajax.getRequest('Email/inbox/notReadCounts').then(data => {
            this.countsData = data;

			logger.debug(`loadNotReadCounts(): this.countsData → ${this.countsData}`);
            if (this.isRendered()) {
                this.renderCounts();
                this.countsIsBeingLoaded = false;

                return;
            }

            this.once('after:render', () => {
                this.renderCounts();
                this.countsIsBeingLoaded = false;
            });
        });
    }

    renderCounts() {
		logger.info('>>> Entering renderCounts()');
        const data = this.countsData;

        for (const id in data) {
            let value = '';
			logger.debug(`renderCounts(): value → ${value}`);

            if (data[id]) {
                value = data[id].toString();
            }

            this.$el.find(`li a.count[data-id="${id}"]`).text(value);
			logger.info('<<< Exiting renderCounts()');
        }
    }
}
