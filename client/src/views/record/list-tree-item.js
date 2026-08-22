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

/** @module views/record/list-tree-item */

import View from 'view';
const logger = console;

class ListTreeRecordItemView extends View {

    template = 'record/list-tree-item'

    isEnd = false
    level = 0
    listViewName = 'views/record/list-tree'

    /**
     * @private
     * @type {import('views/record/list-tree').default}
     */
    rootView

    /**
     * @type {boolean}
     */
    isUnfolded = false

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            name: this.model.attributes.name,
            isUnfolded: this.isUnfolded,
            showFold: this.isUnfolded && !this.isEnd,
            showUnfold: !this.isUnfolded && !this.isEnd,
            isEnd: this.isEnd,
            isSelected: this.isSelected,
            readOnly: this.readOnly,
            isMovable: this.options.moveSupported && !this.options.readOnly,
        };
    }

    /**
     * @param {{
     *     moveSupported: boolean,
     *     readOnly: boolean,
     *     isSelected?: boolean,
     *     level?: number,
     *     selectedData?: {path: string, name: Record},
     *     rootView: import('views/record/list-tree').default,
     *     selectable?: boolean,
     *     createDisabled?: boolean,
     * }} options
     */
    constructor(options) {
        super(options);
		logger.debug(`>>> Entering constructor(options=${options})`);

        this.options = options;
		logger.debug(`constructor(options=${options}): this.options → ${this.options}`);
    }

    setIsSelected() {
		logger.debug('>>> Entering setIsSelected()');
        this.isSelected = true;
        this.selectedData.id = this.model.id;

		logger.debug(`setIsSelected(): this.isSelected → ${this.isSelected}`);
        const path = this.selectedData.path;
        const names = this.selectedData.names;

        path.length = 0;
		logger.debug(`setIsSelected(): path.length → ${path.length}`);

        let view = this;
		logger.debug(`setIsSelected(): view → ${view}`);

        while (1) {
            path.unshift(view.model.id);
            names[view.model.id] = view.model.attributes.name;

            if (view.getParentListView().level) {
                view = view.getParentView().getParentView();
            } else {
				logger.debug('<<< Exiting setIsSelected()');
                break;
            }
        }
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.addActionHandler('unfold', e => {
            this.unfold();

            e.stopPropagation();
        });

        this.addActionHandler('fold', e => {
            this.fold()

            e.stopPropagation();
        });

        this.addActionHandler('remove', e => {
            this.actionRemove();

            e.stopPropagation();
        });

        if ('level' in this.options) {
            this.level = this.options.level;
        }

		logger.debug(`setup(): this.level → ${this.level}`);
        if ('isSelected' in this.options) {
            this.isSelected = this.options.isSelected;
        }

		logger.debug(`setup(): this.isSelected → ${this.isSelected}`);
        if ('selectedData' in this.options) {
            this.selectedData = this.options.selectedData;
        }

		logger.debug(`setup(): this.selectedData → ${this.selectedData}`);
        this.readOnly = this.options.readOnly;

		logger.debug(`setup(): this.readOnly → ${this.readOnly}`);
        if ('createDisabled' in this.options) {
            this.createDisabled = this.options.createDisabled;
        }

		logger.debug(`setup(): this.createDisabled → ${this.createDisabled}`);
        if (this.readOnly) {
            this.createDisabled = true;
        }

        this.rootView = this.options.rootView;
        this.scope = this.model.entityType;
		logger.debug(`setup(): this.rootView → ${this.rootView}`);

        this.isUnfolded = false;
		logger.debug(`setup(): this.scope → ${this.scope}`);

        const childCollection = this.model.get('childCollection');
		logger.debug(`setup(): childCollection → ${childCollection}`);
		logger.debug(`setup(): this.isUnfolded → ${this.isUnfolded}`);

        if ((childCollection && childCollection.length === 0) || this.model.isEnd) {
            if (this.createDisabled) {
                this.isEnd = true;
				logger.debug(`setup(): this.isEnd → ${this.isEnd}`);
            }
        }
        else if (childCollection) {
            childCollection.models.forEach(model => {
                if (~this.selectedData.path.indexOf(model.id)) {
                    this.isUnfolded = true;
                }
            });

            if (this.isUnfolded) {
                this.createChildren();
            }
        }

        this.on('select', o => {
            this.getParentListView().trigger('select', o);
        });
    }

    /**
     * @return {module:views/record/list-tree}
     */
    getParentListView() {
		logger.debug('>>> Entering getParentListView()');
		logger.debug('<<< Exiting getParentListView()');
        return /** @type module:views/record/list-tree */this.getParentView();
    }

    /**
     * @private
     */
    createChildren() {
		logger.debug('>>> Entering createChildren()');
        const childCollection = this.model.get('childCollection');

		logger.debug(`createChildren(): childCollection → ${childCollection}`);
        let callback = null;

        if (this.isRendered()) {
            callback = view => {
                this.listenToOnce(view, 'after:render', () => {
                    this.trigger('children-created');
                });

                view.render();
            };
			logger.debug('<<< Exiting createChildren()');
        }

        this.createView('children', this.listViewName, {
            collection: childCollection,
            selector: '> .children',
            createDisabled: this.options.createDisabled,
            readOnly: this.options.readOnly,
            level: this.level + 1,
            selectedData: this.selectedData,
            model: this.model,
            selectable: this.options.selectable,
            rootView: this.rootView,
        }, callback);
    }

    /**
     * @private
     */
    checkLastChildren() {
		logger.debug('>>> Entering checkLastChildren()');
        Espo.Ajax
            .getRequest(`${this.collection.entityType}/action/lastChildrenIdList`, {parentId: this.model.id})
            .then(idList => {
                const childrenView = this.getChildrenView();
				logger.debug(`checkLastChildren(): childrenView → ${childrenView}`);

                if (!childrenView) {
                    return;
                }

                idList.forEach(id => {
                    const model = this.model.get('childCollection').get(id);

                    if (model) {
                        model.isEnd = true;
						logger.debug(`checkLastChildren(): model.isEnd → ${model.isEnd}`);
                    }

                    /** @type {ListTreeRecordItemView|null} */
                    const itemView = childrenView.getView(id);

                    if (!itemView) {
                        return;
                    }

                    itemView.isEnd = true;
					logger.debug(`checkLastChildren(): itemView.isEnd → ${itemView.isEnd}`);

                    itemView.afterIsEnd();
                });

                // @todo Refactor.
                this.model.lastAreChecked = true;
            });
			logger.debug('<<< Exiting checkLastChildren()');
    }

    /**
     * Unfold.
     */
    async unfold() {
		logger.debug('>>> Entering unfold()');
        if (this.createDisabled) {
            this.once('children-created', () => {
                if (!this.model.lastAreChecked) {
                    this.checkLastChildren();
                }
            });
        }

        const childCollection = this.model.get('childCollection');
		logger.debug(`unfold(): childCollection → ${childCollection}`);

        if (childCollection != null) {
            this.createChildren();
            this.isUnfolded = true;
            this.afterUnfold();
			logger.debug(`unfold(): this.isUnfolded → ${this.isUnfolded}`);

            this.trigger('after:unfold');

            return;
        }

        const collection = await this.getCollectionFactory().create(this.scope);
		logger.debug(`unfold(): collection → ${collection}`);

        collection.url = this.collection.url;
		logger.debug(`unfold(): collection.url → ${collection.url}`);
        collection.parentId = this.model.id;
		logger.debug(`unfold(): collection.parentId → ${collection.parentId}`);

        Espo.Ui.notifyWait();

        this.listenToOnce(collection, 'sync', () => {
            Espo.Ui.notify(false);

            this.model.set('childCollection', collection);

            this.createChildren();

            this.isUnfolded = true;

            if (collection.length || !this.createDisabled) {
                this.afterUnfold();

                this.trigger('after:unfold');
            } else {
                this.isEnd = true;

				logger.debug(`unfold(): this.isEnd → ${this.isEnd}`);
                this.afterIsEnd();
            }
        });

        await collection.fetch();
		const _startApi_unfold = Date.now();
    }

    fold() {
		logger.debug('>>> Entering fold()');
        this.clearView('children');

        this.isUnfolded = false;

		logger.debug(`fold(): this.isUnfolded → ${this.isUnfolded}`);
        this.afterFold();
		logger.debug('<<< Exiting fold()');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        if (this.isUnfolded) {
            this.afterUnfold();
        } else {
            this.afterFold();
        }

        if (this.isEnd) {
            this.afterIsEnd();
        }

        if (!this.readOnly) {
            const $remove = this.$el.find('> .cell [data-action="remove"]');

            this.$el.find('> .cell').on('mouseenter', () => {
                if (this.rootView.movedId) {
                    return;
                }
                $remove.removeClass('hidden');
            });

            this.$el.find('> .cell').on('mouseleave', () => {
                $remove.addClass('hidden');
            });
			logger.debug('<<< Exiting afterRender()');
        }
    }

    /**
     * @private
     */
    afterFold() {
		logger.debug('>>> Entering afterFold()');
        this.$el.find('a[data-action="fold"][data-id="'+this.model.id+'"]').addClass('hidden');
        this.$el.find('a[data-action="unfold"][data-id="'+this.model.id+'"]').removeClass('hidden');
        this.$el.find(' > .children').addClass('hidden');
		logger.debug('<<< Exiting afterFold()');
    }

    /**
     * @private
     */
    afterUnfold() {
		logger.debug('>>> Entering afterUnfold()');
        this.$el.find('a[data-action="unfold"][data-id="'+this.model.id+'"]').addClass('hidden');
        this.$el.find('a[data-action="fold"][data-id="'+this.model.id+'"]').removeClass('hidden');
        this.$el.find(' > .children').removeClass('hidden');
		logger.debug('<<< Exiting afterUnfold()');
    }

    afterIsEnd() {
		logger.debug('>>> Entering afterIsEnd()');
        this.$el.find('a[data-action="unfold"][data-id="'+this.model.id+'"]').addClass('hidden');
        this.$el.find('a[data-action="fold"][data-id="'+this.model.id+'"]').addClass('hidden');
        this.$el.find('span[data-name="white-space"][data-id="'+this.model.id+'"]').removeClass('hidden');
        this.$el.find(' > .children').addClass('hidden');
		logger.debug('<<< Exiting afterIsEnd()');
    }

    /*getCurrentPath() {
		logger.debug('>>> Entering getCurrentPath()');
        let pointer = this;
        const path = [];
		logger.debug(`getCurrentPath(): pointer → ${pointer}`);

        while (true) {
            path.unshift(pointer.model.id);

            if (pointer.getParentView() === this.rootView) {
                break;
            }

            pointer = pointer.getParentView().getParentView();
			logger.debug('<<< Exiting getCurrentPath()');
        }

        return path;
    }*/

    /**
     * @private
     */
    async actionRemove() {
		logger.debug('>>> Entering actionRemove()');
        await this.confirm({
            message: this.translate('removeRecordConfirmation', 'messages', this.scope),
            confirmText: this.translate('Remove'),
        });

        await this.model.destroy({wait: true});

        this.remove();
		logger.debug('<<< Exiting actionRemove()');
    }

    /**
     * @return {module:views/record/list-tree}
     */
    getChildrenView() {
		logger.debug('>>> Entering getChildrenView()');
		logger.debug('<<< Exiting getChildrenView()');
        return /** @type module:views/record/list-tree */this.getView('children');
    }
}

export default ListTreeRecordItemView;
