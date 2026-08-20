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

/** @module views/stream/record/list */

import ListExpandedRecordView from 'views/record/list-expanded';
const logger = console;

class ListStreamRecordView extends ListExpandedRecordView {

    type = 'listStream'

    massActionsDisabled = true


    /**
     * @private
     * @type {boolean}
     */
    isUserStream

    setup() {
		logger.debug('>>> Entering setup()');
        this.isUserStream = this.options.isUserStream || false;

        this.itemViews = this.getMetadata().get('clientDefs.Note.itemViews') || {};
		logger.debug(`setup(): this.isUserStream → ${this.isUserStream}`);

        super.setup();

        this.isRenderingNew = false;

		logger.debug(`setup(): this.isRenderingNew → ${this.isRenderingNew}`);
        this.listenTo(this.collection, 'update-sync', () => {
            this.buildRows(() => this.reRender());
        });

        if (this.isUserStream || this.model.entityType === 'User') {
            const collection = /** @type {import('collections/note').default} */this.collection;
			logger.debug(`setup(): collection → ${collection}`);

            collection.reactionsCheckMaxSize = this.getConfig().get('streamReactionsCheckMaxSize') || 0;
        }

        this.listenTo(this.collection, 'sync', (c, r, options) => {
            if (!options.fetchNew) {
                return;
            }

            if (this.isRenderingNew) {
                // Prevent race condition.
                return;
            }

            const lengthBeforeFetch = options.lengthBeforeFetch || 0;

            if (lengthBeforeFetch === 0) {
                this.buildRows(() => this.reRender());

                return;
            }

            const $list = this.$el.find(this.listContainerEl);

            const rowCount = this.collection.length - lengthBeforeFetch;

            if (rowCount === 0) {
                return;
            }

            this.isRenderingNew = true;

            for (let i = rowCount - 1; i >= 0; i--) {
                const model = this.collection.at(i);
				logger.debug(`setup(): model → ${model}`);

                this.buildRow(i, model, view => {
                    if (i === 0) {
                        this.isRenderingNew = false;
                    }

                    let $row = $(this.getRowContainerHtml(model.id));

                    // Prevent a race condition issue.
                    const $existingRow = this.$el.find(`[data-id="${model.id}"]`);

                    if ($existingRow.length) {
                        $row = $existingRow;
                    }

                    if (!$existingRow.length) {
                        $list.prepend($row);
                    }

                    view.render();
                });
            }
        });

        this.events['auxclick a[href][data-scope][data-id]'] = e => {
            const isCombination = e.button === 1 && (e.ctrlKey || e.metaKey);
			logger.debug(`setup(): isCombination → ${isCombination}`);

            if (!isCombination) {
                return;
            }

            const $target = $(e.currentTarget);

            const id = $target.attr('data-id');
			logger.debug(`setup(): id → ${id}`);
            const scope = $target.attr('data-scope');
			logger.debug(`setup(): scope → ${scope}`);

            e.preventDefault();
			logger.debug('<<< Exiting setup()');
            e.stopPropagation();

            this.actionQuickView({
                id: id,
                scope: scope,
            });
        };
    }

    buildRow(i, model, callback) {
		logger.debug(`>>> Entering buildRow(i=${i},model=${model},callback=${callback})`);
        const key = model.id;

		logger.warn(`buildRow(i=${i},model=${model},callback=${callback}): key → ${key}`);
        this.rowList.push(key);

        const type = model.get('type');
		logger.debug(`<<< Exiting buildRow(i=${i},model=${model},callback=${callback})`);
        const viewName = this.itemViews[type] || 'views/stream/notes/' + Espo.Utils.camelCaseToHyphen(type);

        this.createView(key, viewName, {
            model: model,
            parentModel: this.model,
            acl: {
                edit: this.getAcl().checkModel(model, 'edit')
            },
            isUserStream: this.options.isUserStream,
            noEdit: this.options.noEdit,
            optionsToPass: ['acl'],
            name: this.type + '-' + model.entityType,
            selector: 'li[data-id="' + model.id + '"]',
            setViewBeforeCallback: this.options.skipBuildRows && !this.isRendered(),
            listType: this.type,
            rowActionsView: this.options.rowActionsView,
        }, callback);
    }

    buildRows(callback) {
		logger.debug(`>>> Entering buildRows(callback=${callback})`);
        this.checkedList = [];
        this.rowList = [];

		logger.debug(`buildRows(callback=${callback}): this.checkedList → ${this.checkedList}`);
        if (this.collection.length > 0) {
            this.wait(true);

            const count = this.collection.models.length;
			logger.debug(`buildRows(callback=${callback}): count → ${count}`);
            let built = 0;

            for (const i in this.collection.models) {
                const model = this.collection.models[i];

                this.buildRow(i, model, () => {
                    built++;

                    if (built === count) {
                        if (typeof callback === 'function') {
                            callback();
                        }

                        this.wait(false);

                        this.trigger('after:build-rows');
                    }
                });
            }

		logger.debug(`buildRows(callback=${callback}): this.rowList → ${this.rowList}`);
            return;
        }

        if (typeof callback === 'function') {
            callback();

            this.trigger('after:build-rows');
        }
		logger.debug(`<<< Exiting buildRows(callback=${callback})`);
    }

    /**
     * Load new records.
     *
     * @return {Promise}
     */
    showNewRecords() {
		logger.debug('>>> Entering showNewRecords()');
        const collection = /** @type {import('collections/note').default} */
            this.collection;
			logger.debug(`showNewRecords(): collection → ${collection}`);

		logger.debug('<<< Exiting showNewRecords()');
        return collection.fetchNew();
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @private
     * @param {{id: string}} data
     */
    actionPin(data) {
		logger.debug(`>>> Entering actionPin(data=${data})`);
        const collection = /** @type {import('collections/note').default} */this.collection;

		logger.debug(`actionPin(data=${data}): collection → ${collection}`);
        Espo.Ui.notifyWait();

        Espo.Ajax.postRequest(`Note/${data.id}/pin`).then(() => {
            Espo.Ui.notify(false);

            const model = collection.get(data.id);
			logger.debug(`actionPin(data=${data}): model → ${model}`);

            if (model) {
                model.set('isPinned', true);
            }

            if (collection.pinnedList) {
                collection.fetchNew();
            }

            collection.trigger('pin', model.id);
        });
		logger.debug(`<<< Exiting actionPin(data=${data})`);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @private
     * @param {{id: string}} data
     */
    actionUnpin(data) {
		logger.debug(`>>> Entering actionUnpin(data=${data})`);
        const collection = /** @type {import('collections/note').default} */this.collection;

		logger.debug(`actionUnpin(data=${data}): collection → ${collection}`);
        Espo.Ui.notifyWait();

        Espo.Ajax.deleteRequest(`Note/${data.id}/pin`).then(() => {
            Espo.Ui.notify(false);

            const model = collection.get(data.id);
			logger.debug(`actionUnpin(data=${data}): model → ${model}`);

            if (model) {
                model.set('isPinned', false);
            }

            if (collection.pinnedList) {
                collection.fetchNew();
            }

            collection.trigger('unpin', model.id);
        });
		logger.debug(`<<< Exiting actionUnpin(data=${data})`);
    }

    // noinspection JSUnusedGlobalSymbols
    /**
     * @private
     * @param {{id: string}} data
     */
    actionQuoteReply(data) {
		logger.debug(`>>> Entering actionQuoteReply(data=${data})`);
        const rowView = this.getView(data.id);

		logger.debug(`actionQuoteReply(data=${data}): rowView → ${rowView}`);
        const selection = window.getSelection();
		logger.debug(`actionQuoteReply(data=${data}): selection → ${selection}`);

        if (selection && selection.anchorNode && selection.focusNode) {
            const postContainer = rowView.element.querySelector('.complex-text');

            if (
                postContainer.contains(selection.anchorNode) &&
                postContainer.contains(selection.focusNode)
            ) {
				logger.debug(`actionQuoteReply(data=${data}): postContainer → ${postContainer}`);
                let contents = '';
				logger.debug(`actionQuoteReply(data=${data}): contents → ${contents}`);

                for (let i = 0; i < selection.rangeCount; i++) {
                    const range = selection.getRangeAt(i);
					logger.debug(`actionQuoteReply(data=${data}): range → ${range}`);

                    const div = document.createElement('div');
					logger.debug(`actionQuoteReply(data=${data}): div → ${div}`);
                    div.appendChild(range.cloneContents());

                    contents += div.innerHTML;
                }

                if (contents) {
                    Espo.loader.requirePromise('turndown')
                        .then(/** typeof import('turndown').default */TurndownService => {
                            const turndownService = (new TurndownService());
							logger.debug(`actionQuoteReply(data=${data}): turndownService → ${turndownService}`);

                            // noinspection JSValidateTypes
                            const code = turndownService.turndown(contents);

                            this.trigger('quote-reply', code);
                        });

                    return;
                }
            }
        }

        const model = this.collection.get(data.id);
		logger.debug(`actionQuoteReply(data=${data}): model → ${model}`);

        if (!model) {
            return;
        }

        const code = model.attributes.post;

        if (!code) {
            return;
        }

        this.trigger('quote-reply', code);
		logger.debug(`<<< Exiting actionQuoteReply(data=${data})`);
    }
}

export default ListStreamRecordView;
