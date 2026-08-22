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

/** @module views/record/list-tree */

import ListRecordView from 'views/record/list';
import RecordModal from 'helpers/record-modal';
import ListTreeDraggableHelper from 'helpers/list/misc/list-tree-draggable';
const logger = console;

class ListTreeRecordView extends ListRecordView {

    template = 'record/list-tree'

    showMore = false
    showCount = false
    checkboxes = false
    rowActionsView = false
    header = false
    listContainerEl = ' > .list > ul'
    checkAllResultDisabled = true
    showRoot = false
    massActionList = ['remove']
    selectable = false
    createDisabled = false
    selectedData = null
    level = 0

    itemViewName = 'views/record/list-tree-item'

    /**
     * @protected
     * @type {boolean}
     */
    readOnly

    expandToggleInactive = false;

    /**
     * @private
     * @type {ListTreeRecordView}
     */
    rootView

    /**
     * @type {string|null}
     */
    movedId = null

    /**
     * @private
     * @type {boolean}
     */
    moveSupported

    /**
     * @private
     * @type {ListTreeDraggableHelper}
     */
    draggableHelper

    // noinspection JSCheckFunctionSignatures
    data() {
		logger.debug('>>> Entering data()');
        const data = super.data();

        data.createDisabled = this.createDisabled;
		logger.debug(`data(): data.createDisabled → ${data.createDisabled}`);

        data.showRoot = this.showRoot;
		logger.debug(`data(): data.showRoot → ${data.showRoot}`);

        if (data.showRoot) {
            data.rootName = this.rootName || this.translate('Top Level');
        }

        if (this.level === 0 && this.selectable && (this.selectedData || {}).id === null) {
            data.rootIsSelected = true;
			logger.debug(`data(): data.rootIsSelected → ${data.rootIsSelected}`);
        }

        if (this.level === 0) {
            data.isExpanded = this.isExpanded;
			logger.debug(`data(): data.isExpanded → ${data.isExpanded}`);
        }

        data.noData = data.createDisabled && !data.rowDataList.length && !data.showRoot;
		logger.debug(`data(): data.noData → ${data.noData}`);
        data.expandToggleInactive = this.expandToggleInactive;
		logger.debug(`data(): data.expandToggleInactive → ${data.expandToggleInactive}`);
        data.hasExpandToggle = !this.getUser().isPortal();

        data.isEditable = this.level === 0 && !this.readOnly;

		logger.debug('<<< Exiting data()');
        return data;
    }

    setup() {
		logger.debug('>>> Entering setup()');
        if ('selectable' in this.options) {
            this.selectable = this.options.selectable;
        }

		logger.debug(`setup(): this.selectable → ${this.selectable}`);
        this.readOnly = this.options.readOnly;
        this.createDisabled = this.readOnly || this.options.createDisabled || this.createDisabled;
		logger.debug(`setup(): this.readOnly → ${this.readOnly}`);
        this.isExpanded = this.options.isExpanded;

		logger.debug(`setup(): this.createDisabled → ${this.createDisabled}`);
        if ('showRoot' in this.options) {
            this.showRoot = this.options.showRoot;
			logger.debug(`setup(): this.isExpanded → ${this.isExpanded}`);

            if ('rootName' in this.options) {
				logger.debug(`setup(): this.showRoot → ${this.showRoot}`);
                this.rootName = this.options.rootName;
            }
        }

		logger.debug(`setup(): this.rootName → ${this.rootName}`);
        if ('level' in this.options) {
            this.level = this.options.level;
        }

		logger.debug(`setup(): this.level → ${this.level}`);
        this.rootView = this.options.rootView || this;

		logger.debug(`setup(): this.rootView → ${this.rootView}`);
        if (this.level === 0) {
            this.selectedData = {
                id: null,
                path: [],
                names: {},
            };
        }

		logger.debug(`setup(): this.selectedData → ${this.selectedData}`);
        if ('selectedData' in this.options) {
            this.selectedData = this.options.selectedData;
        }

        this.entityType = this.collection.entityType;

		logger.debug(`setup(): this.entityType → ${this.entityType}`);
        this.moveSupported = !!this.getMetadata().get(`entityDefs.${this.entityType}.fields.order`);

        super.setup();

        if (this.selectable) {
            this.on('select', o => {
                if (o.id) {
                    this.$el.find('a.link[data-id="'+o.id+'"]').addClass('text-bold');

                    if (this.level === 0) {
                        this.$el.find('a.link').removeClass('text-bold');
                        this.$el.find('a.link[data-id="'+o.id+'"]').addClass('text-bold');

                        this.setSelected(o.id);

                        o.selectedData = this.selectedData;
						logger.debug(`setup(): o.selectedData → ${o.selectedData}`);
                    }
                }

                if (this.level > 0) {
                    this.getParentView().trigger('select', o);
                }
            });
        }

        if (this.level === 0) {
            this.once('after:render', () => {
                const collection = /** @type {import('collections/tree').default} */this.collection;
				logger.debug(`setup(): collection → ${collection}`);

                if (collection.openPath) {
                    /**
                     * @param {ListTreeRecordView} view
                     * @param {string[]} path
                     */
                    const open = async (view, path) => {
                        path = [...path];
                        const id = path.shift()

                        const itemView = view.getItemViews().find(view => view.model.id === id);
						logger.debug(`open(view=${view},path=${path}): itemView → ${itemView}`);

                        if (!itemView) {
                            return;
                        }

                        await itemView.unfold();

                        if (!path.length) {
                            return;
                        }

                        await open(itemView.getChildrenView(), path);
						logger.debug(`<<< Exiting open(view=${view},path=${path})`);
                    }

                    open(this, collection.openPath);

                    collection.openPath = null;
					logger.debug(`setup(): collection.openPath → ${collection.openPath}`);
                }
            });
        }

        this.listenTo(this.collection, 'model-sync', (/** import('model').default */m, /** Record */o) => {
            if (o.action === 'destroy') {
                const index = this.rowList.findIndex(it => it === m.id);

                if (index > -1) {
                    this.rowList.splice(index, 1);
					logger.debug('<<< Exiting setup()');
                }
            }
        });
    }

    onRemove() {
		logger.debug('>>> Entering onRemove()');
        super.onRemove();

        if (this.draggableHelper) {
            this.draggableHelper.destroy();
			logger.debug('<<< Exiting onRemove()');
        }
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        super.afterRender();

        if (this.level === 0 && !this.readOnly && this.moveSupported) {
            this.initDraggableRoot();
			logger.debug('<<< Exiting afterRender()');
        }
    }

    /**
     * @param {string|null} id
     */
    setSelected(id) {
		logger.debug(`>>> Entering setSelected(id=${id})`);
        if (id === null) {
            this.selectedData.id = null;
        } else {
            this.selectedData.id = id;
        }

        this.rowList.forEach(key => {
            const view = /** @type module:views/record/list-tree-item */this.getView(key);
			logger.debug(`setSelected(id=${id}): view → ${view}`);

            if (view.model.id === id) {
                view.setIsSelected();
            } else {
                view.isSelected = false;
				logger.debug(`setSelected(id=${id}): view.isSelected → ${view.isSelected}`);
            }

            if (view.hasView('children')) {
                view.getChildrenView().setSelected(id);
				logger.debug(`<<< Exiting setSelected(id=${id})`);
            }
        });
    }

    /**
     * @return {import('views/record/list-tree-item').default[]}
     */
    getItemViews() {
		logger.debug('>>> Entering getItemViews()');
		logger.debug('<<< Exiting getItemViews()');
        return this.rowList.map(key => this.getView(key));
    }

    buildRows(callback) {
		logger.debug(`>>> Entering buildRows(callback=${callback})`);
        this.checkedList = [];
        this.rowList = [];

		logger.debug(`buildRows(callback=${callback}): this.checkedList → ${this.checkedList}`);
        if (this.collection.length > 0) {
            this.wait(true);
			logger.debug(`buildRows(callback=${callback}): this.rowList → ${this.rowList}`);

            const modelList = this.collection.models;
            const count = modelList.length;
			logger.debug(`buildRows(callback=${callback}): count → ${count}`);
            let built = 0;

            modelList.forEach(model => {
                const key = model.id;
				logger.warn(`buildRows(callback=${callback}): key → ${key}`);

                this.rowList.push(key);

                this.createView(key, this.itemViewName, {
                    model: model,
                    collection: this.collection,
                    selector: this.getRowSelector(model.id),
                    createDisabled: this.createDisabled,
                    readOnly: this.readOnly,
                    level: this.level,
                    isSelected: model.id === this.selectedData.id,
                    selectedData: this.selectedData,
                    selectable: this.selectable,
                    setViewBeforeCallback: this.options.skipBuildRows && !this.isRendered(),
                    rootView: this.rootView,
                    moveSupported: this.moveSupported,
                }, () => {
                    built++;

                    if (built === count) {
                        if (typeof callback === 'function') {
                            callback();
                        }

                        this.wait(false);
                    }
                });
            });

            return;
        }

        if (typeof callback === 'function') {
            callback();
        }
		logger.debug(`<<< Exiting buildRows(callback=${callback})`);
    }

    getRowSelector(id) {
		logger.debug(`>>> Entering getRowSelector(id=${id})`);
		logger.debug(`<<< Exiting getRowSelector(id=${id})`);
        return 'li[data-id="' + id + '"]';
    }

    getCellSelector(model, item) {
		logger.debug(`>>> Entering getCellSelector(model=${model},item=${item})`);
		logger.debug(`<<< Exiting getCellSelector(model=${model},item=${item})`);
        return `${this.getSelector() + this.getRowSelector(model.id)} span.cell[data-name="${item.name}"]`;
    }

    getCreateAttributes() {
		logger.debug('>>> Entering getCreateAttributes()');
		logger.debug('<<< Exiting getCreateAttributes()');
        return {};
    }

    // noinspection JSUnusedGlobalSymbols
    actionCreate(data, e) {
		logger.debug(`>>> Entering actionCreate(data=${data},e=${e})`);
        e.stopPropagation();

        const attributes = this.getCreateAttributes();
		logger.debug(`actionCreate(data=${data},e=${e}): attributes → ${attributes}`);

        let maxOrder = 0;
		logger.debug(`actionCreate(data=${data},e=${e}): maxOrder → ${maxOrder}`);

        this.collection.models.forEach(m => {
            if (m.get('order') > maxOrder) {
                maxOrder = m.get('order');
            }
        });

        attributes.order = maxOrder + 1;
		logger.debug(`actionCreate(data=${data},e=${e}): attributes.order → ${attributes.order}`);

        attributes.parentId = null;
		logger.debug(`actionCreate(data=${data},e=${e}): attributes.parentId → ${attributes.parentId}`);
        attributes.parentName = null;
		logger.debug(`actionCreate(data=${data},e=${e}): attributes.parentName → ${attributes.parentName}`);

        if (this.model) {
            attributes.parentId = this.model.id;
            attributes.parentName = this.model.attributes.name;
        }

        const helper = new RecordModal();

        helper.showCreate(this, {
            entityType: this.entityType,
            attributes: attributes,
            afterSave: model => {
                const collection = /** @type {import('collections/tree').default} collection */
                    this.collection;

                model.set('childCollection', collection.createSeed());

                if (model.attributes.parentId !== attributes.parentId) {
					logger.debug(`actionCreate(data=${data},e=${e}): helper → ${helper}`);
					logger.debug(`actionCreate(data=${data},e=${e}): collection → ${collection}`);
                    let v = this;

					logger.debug(`actionCreate(data=${data},e=${e}): v → ${v}`);
                    while (1) {
                        if (v.level) {
                            v = v.getParentView().getParentView();
                        } else {
                            break;
                        }
                    }

                    v.collection.fetch();
					const _start_actionCreate = Date.now();
					logger.info(`actionCreate(data=${data}, e=${e}): API call took ${Date.now() - _start_actionCreate} ms`);

                    return;
                }

                this.collection.fetch();
            },
        });
		logger.debug(`<<< Exiting actionCreate(data=${data},e=${e})`);
    }

    // noinspection JSUnusedGlobalSymbols
    actionSelectRoot() {
		logger.debug('>>> Entering actionSelectRoot()');
        this.trigger('select', {id: null});

        if (this.selectable) {
            this.$el.find('a.link').removeClass('text-bold');
            this.$el.find('a.link[data-action="selectRoot"]').addClass('text-bold');

            this.setSelected(null);
			logger.debug('<<< Exiting actionSelectRoot()');
        }
    }

    /**
     * @private
     */
    initDraggableRoot() {
		logger.debug('>>> Entering initDraggableRoot()');
        if (!this.draggableHelper) {
            this.draggableHelper = new ListTreeDraggableHelper(this);
        }

        this.draggableHelper.init();
		logger.debug('<<< Exiting initDraggableRoot()');
    }
}

export default ListTreeRecordView;
