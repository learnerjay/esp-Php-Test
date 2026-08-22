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

/** @module views/modals/detail */

import ModalView from 'views/modal';
import ActionItemSetup from 'helpers/action-item-setup';
import Backbone from 'backbone';
import RecordModal from 'helpers/record-modal';
import Utils from 'utils';
import _ from 'underscore';
const logger = console;

/**
 * A quick view modal.
 */
class DetailModalView extends ModalView {

    template = 'modals/detail'

    cssName = 'detail-modal'
    className = 'dialog dialog-record'
    editDisabled = false
    fullFormDisabled = false
    detailView = null
    removeDisabled = true
    backdrop = true
    fitHeight = true
    sideDisabled = false
    bottomDisabled = false
    fixedHeaderHeight = true
    flexibleHeaderFontSize = true
    duplicateAction = false

    /**
     * @private
     * @type {string}
     */
    nameAttribute

    shortcutKeys = {
        /** @this DetailModalView */
        'Control+Space': function (e) {
			logger.debug(`>>> Entering function(e=${e})`);
            if (this.editDisabled) {
                return;
            }

            if (Utils.isKeyEventInTextInput(e)) {
                return;
            }

            if (this.buttonList.findIndex(item => item.name === 'edit') === -1) {
                return;
            }

            e.stopPropagation();
            e.preventDefault();

			logger.debug(`<<< Exiting function(e=${e})`);
            this.actionEdit()
                .then(view => {
                    view.$el
                        .find('.form-control:not([disabled])')
                        .first()
                        .focus();
                });
        },
        /** @this DetailModalView */
        'Control+Backslash': function (e) {
            this.getRecordView().handleShortcutKeyControlBackslash(e);
        },
        /** @this DetailModalView */
        'Control+ArrowLeft': function (e) {
            this.handleShortcutKeyControlArrowLeft(e);
        },
        /** @this DetailModalView */
        'Control+ArrowRight': function (e) {
            this.handleShortcutKeyControlArrowRight(e);
        },
    }

    /**
     * @typedef {Record} module:views/modals/detail~options
     *
     * @property {string} entityType An entity type.
     * @property {string} [id] An ID.
     * @property {string} [layoutName] A layout name.
     * @property {import('view-record-helper')} [recordHelper] A record helper.
     * @property {boolean} [editDisabled] Disable edit.
     * @property {boolean} [removeDisabled] Disable remove.
     * @property {boolean} [fullFormDisabled] Disable full-form.
     * @property {boolean} [quickEditDisabled] Disable quick edit.
     * @property {string} [rootUrl] A root URL.
     * @property {string} [fullFormUrl] A full-form URL. As of v9.0.
     */

    /**
     * @param {module:views/modals/detail~options} options
     */
    constructor(options) {
        super(options);
		logger.debug(`>>> Entering constructor(options=${options})`);
		logger.debug(`<<< Exiting constructor(options=${options})`);
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.scope = this.scope || this.options.scope || this.options.entityType;
        this.entityType = this.options.entityType || this.scope;
        this.id = this.options.id;
		logger.debug(`setup(): this.scope → ${this.scope}`);

        this.buttonList = [];

		logger.debug(`setup(): this.entityType → ${this.entityType}`);
        if ('editDisabled' in this.options) {
            this.editDisabled = this.options.editDisabled;
			logger.debug(`setup(): this.id → ${this.id}`);
        }

        if (this.options.removeDisabled !== undefined) {
			logger.debug(`setup(): this.buttonList → ${this.buttonList}`);
            this.removeDisabled = this.options.removeDisabled;
        }

        this.editDisabled = this.getMetadata().get(['clientDefs', this.entityType, 'editDisabled']) ||
            this.editDisabled;
        this.removeDisabled = this.getMetadata().get(['clientDefs', this.entityType, 'removeDisabled']) ||
            this.removeDisabled;
			logger.debug(`setup(): this.editDisabled → ${this.editDisabled}`);
			logger.debug(`setup(): this.removeDisabled → ${this.removeDisabled}`);

        this.nameAttribute = this.getMetadata().get(`clientDefs.${this.entityType}.nameAttribute`) || 'name';

        this.fullFormDisabled = this.options.fullFormDisabled || this.fullFormDisabled;
        this.layoutName = this.options.layoutName || this.layoutName;
		logger.debug(`setup(): this.fullFormDisabled → ${this.fullFormDisabled}`);

        this.setupRecordButtons();
		logger.debug(`setup(): this.layoutName → ${this.layoutName}`);

        if (this.model) {
            this.controlRecordButtonsVisibility();
        }

        if (!this.fullFormDisabled) {
            this.buttonList.push({
                name: 'fullForm',
                label: 'Full Form',
            });
        }

        this.buttonList.push({
            name: 'cancel',
            label: 'Close',
            title: 'Esc',
        });

        if (this.model && this.model.collection && !this.navigateButtonsDisabled) {
            this.buttonList.push({
                name: 'previous',
                html: '<span class="fas fa-chevron-left"></span>',
                title: this.translate('Previous Entry'),
                position: 'right',
                className: 'btn-icon margin-left',
                style: 'text',
                disabled: true,
            });

            this.buttonList.push({
                name: 'next',
                html: '<span class="fas fa-chevron-right"></span>',
                title: this.translate('Next Entry'),
                position: 'right',
                className: 'btn-icon',
                style: 'text',
                disabled: true,
            });

            this.indexOfRecord = this.model.collection.indexOf(this.model);
        }
        else {
            this.navigateButtonsDisabled = true;
        }

		logger.debug(`setup(): this.navigateButtonsDisabled → ${this.navigateButtonsDisabled}`);
        this.waitForView('record');

        this.sourceModel = this.model;

		logger.debug(`setup(): this.sourceModel → ${this.sourceModel}`);
        this.getModelFactory().create(this.entityType).then(async model => {
            if (!this.sourceModel) {
                this.model = model;
                this.model.id = this.id;
				logger.debug(`setup(): this.model → ${this.model}`);

                this.setupAfterModelCreated();

                this.listenTo(this.model, 'sync', () => {
                    this.controlRecordButtonsVisibility();

                    this.trigger('model-sync');
                });

                this.listenToOnce(this.model, 'sync', () => {
                    this.setupActionItems();
                    this.createRecordView();
                });

                await this.setupLate();

                await this.model.fetch();
				const _start_setup = Date.now();
				logger.info(`setup(): API call took ${Date.now() - _start_setup} ms`);

                return;
            }

            this.cloneSourceModel();

            this.setupAfterModelCreated();

            this.listenTo(this.model, 'change', () => {
                this.sourceModel.set(this.model.getClonedAttributes());
            });

            this.listenTo(this.model, 'sync', () => {
                this.controlRecordButtonsVisibility();

                this.trigger('model-sync');
            });

            this.once('after:render', () => {
                this.model.fetch();
            });

            this.setupActionItems();
            this.createRecordView();
        });

        this.listenToOnce(this.getRouter(), 'routed', () => {
            this.remove();
        });

        if (this.duplicateAction && this.getAcl().checkScope(this.entityType, 'create')) {
			logger.debug('<<< Exiting setup()');
            this.addDropdownItem({
                name: 'duplicate',
                label: 'Duplicate',
                groupIndex: 0,
                iconClass: 'far fa-copy',
            });
        }
    }

    /**
     * @private
     */
    cloneSourceModel() {
		logger.debug('>>> Entering cloneSourceModel()');
        this.model = this.sourceModel.clone();

		const _start_cloneSourceModel = Date.now();
        const sourceCollection = this.sourceModel.collection;

        if (!sourceCollection) {
			logger.info(`cloneSourceModel(): API call took ${Date.now() - _start_cloneSourceModel} ms`);
            return;
        }

        this.model.collection = sourceCollection.clone();

        this.listenTo(this.model.collection, 'update-source', () => sourceCollection.fetch())
		logger.debug('<<< Exiting cloneSourceModel()');
    }

    /**
     * Additional setup with the model ready.
     *
     * @protected
     * @since 9.3.0
     */
    async setupLate() {}

    /** @private */
    setupActionItems() {
		logger.debug('>>> Entering setupActionItems()');
        const actionItemSetup = new ActionItemSetup();

        actionItemSetup.setup({
            view: this,
            type: 'modalDetailActionList',
            waitFunc: promise => this.wait(promise),
            addFunc: item => this.addDropdownItem(item),
            showFunc: name => this.showActionItem(name),
            hideFunc: name => this.hideActionItem(name),
            listenToViewModelSync: true,
        });
		logger.debug('<<< Exiting setupActionItems()');
    }

    /**
     * @protected
     */
    setupAfterModelCreated() {}

    /**
     * @protected
     */
    setupRecordButtons() {
		logger.debug('>>> Entering setupRecordButtons()');
        if (!this.removeDisabled) {
            this.addRemoveButton();
        }

        if (!this.editDisabled) {
            this.addEditButton();
			logger.debug('<<< Exiting setupRecordButtons()');
        }
    }

    /**
     * @protected
     */
    controlRecordButtonsVisibility() {
		logger.debug('>>> Entering controlRecordButtonsVisibility()');
        if (this.getAcl().check(this.model, 'edit')) {
            this.showButton('edit');
        } else {
            this.hideButton('edit');
        }

        if (this.getAcl().check(this.model, 'delete')) {
            this.showActionItem('remove');
        } else {
            this.hideActionItem('remove');
			logger.debug('<<< Exiting controlRecordButtonsVisibility()');
        }
    }

    addEditButton() {
		logger.debug('>>> Entering addEditButton()');
        this.addButton({
            name: 'edit',
            label: 'Edit',
            title: 'Ctrl+Space',
        }, true);
		logger.debug('<<< Exiting addEditButton()');
    }

    // noinspection JSUnusedGlobalSymbols
    removeEditButton() {
		logger.debug('>>> Entering removeEditButton()');
        this.removeButton('edit');
		logger.debug('<<< Exiting removeEditButton()');
    }

    addRemoveButton() {
		logger.debug('>>> Entering addRemoveButton()');
        this.addDropdownItem({
            name: 'remove',
            label: 'Remove',
            groupIndex: 0,
            iconClass: 'fas fa-times',
        });
		logger.debug('<<< Exiting addRemoveButton()');
    }

    // noinspection JSUnusedGlobalSymbols
    removeRemoveButton() {
		logger.debug('>>> Entering removeRemoveButton()');
        this.removeButton('remove');
		logger.debug('<<< Exiting removeRemoveButton()');
    }

    /**
     * @internal Used. Do not remove.
     */
    getScope() {
		logger.debug('>>> Entering getScope()');
		logger.debug('<<< Exiting getScope()');
        return this.scope;
    }

    createRecordView(callback) {
		logger.debug(`>>> Entering createRecordView(callback=${callback})`);
        const model = this.model;
        const scope = this.getScope();
		logger.debug(`createRecordView(callback=${callback}): scope → ${scope}`);

        this.headerHtml = '';

        this.headerHtml += $('<span>')
            .text(this.getLanguage().translate(scope, 'scopeNames'))
            .get(0).outerHTML;

		logger.debug(`createRecordView(callback=${callback}): this.headerHtml → ${this.headerHtml}`);
        if (model.attributes[this.nameAttribute]) {
            this.headerHtml += ' ' +
                $('<span>')
                    .addClass('chevron-right')
                    .get(0).outerHTML;

            this.headerHtml += ' ' +
                $('<span>')
                    .text(model.attributes[this.nameAttribute])
                    .get(0).outerHTML;
        }

        if (!this.fullFormDisabled) {
            const url = this.options.fullFormUrl || `#${scope}/view/${this.id}`;

            this.headerHtml =
                $('<a>')
                    .attr('href', url)
                    .addClass('action font-size-flexible')
                    .attr('title', this.translate('Full Form'))
                    .attr('data-action', 'fullForm')
                    .append(this.headerHtml)
                    .get(0).outerHTML;
        }

        this.headerHtml = this.getHelper().getScopeColorIconHtml(this.entityType) + this.headerHtml;

        if (!this.editDisabled) {
            const editAccess = this.getAcl().check(model, 'edit', true);
			logger.debug(`createRecordView(callback=${callback}): editAccess → ${editAccess}`);

            if (editAccess) {
                this.showButton('edit');
            } else {
                this.hideButton('edit');

                if (editAccess === null) {
                    this.listenToOnce(model, 'sync', () => {
                        if (this.getAcl().check(model, 'edit')) {
                            this.showButton('edit');
                        }
                    });
                }
            }
        }

        if (!this.removeDisabled) {
            const removeAccess = this.getAcl().check(model, 'delete', true);
			logger.debug(`createRecordView(callback=${callback}): removeAccess → ${removeAccess}`);

            if (removeAccess) {
                this.showActionItem('remove');
            } else {
                this.hideActionItem('remove');

                if (removeAccess === null) {
                    this.listenToOnce(model, 'sync', () => {
                        if (this.getAcl().check(model, 'delete')) {
                            this.showActionItem('remove');
                        }
                    });
                }
            }
        }

        const viewName =
            this.detailView ||
            this.getMetadata().get(['clientDefs', model.entityType, 'recordViews', 'detailSmall']) ||
            this.getMetadata().get(['clientDefs', model.entityType, 'recordViews', 'detailQuick']) ||
            'views/record/detail-small';

        const options = {
            model: model,
            fullSelector: this.containerSelector + ' .record-container',
            type: 'detailSmall',
            layoutName: this.layoutName || 'detailSmall',
            buttonsDisabled: true,
            inlineEditDisabled: true,
            sideDisabled: this.sideDisabled,
            bottomDisabled: this.bottomDisabled,
            recordHelper: this.options.recordHelper,
            exit: function () {
			logger.debug('>>> Entering exit()');
            },
        };

        this.createView('record', viewName, options, callback);
		logger.debug(`<<< Exiting createRecordView(callback=${callback})`);
    }

    /**
     * @return {import('views/record/detail').default}
     */
    getRecordView() {
		logger.debug('>>> Entering getRecordView()');
		logger.debug('<<< Exiting getRecordView()');
        return /** @type {import('views/record/detail').default} */this.getView('record');
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        super.afterRender();

        setTimeout(() => {
            this.$el.children().first().scrollTop(0);
        }, 50);

        if (!this.navigateButtonsDisabled) {
            this.controlNavigationButtons();
			logger.debug('<<< Exiting afterRender()');
        }
    }

    controlNavigationButtons() {
		logger.debug('>>> Entering controlNavigationButtons()');
        const recordView = this.getRecordView();

		logger.debug(`controlNavigationButtons(): recordView → ${recordView}`);
        if (!recordView) {
            return;
        }

        const collection = this.model.collection;

        const indexOfRecord = this.indexOfRecord;

        let previousButtonEnabled = false;
        let nextButtonEnabled = false;

        if (indexOfRecord > 0 || collection.offset > 0) {
            previousButtonEnabled = true;
        }

        if (indexOfRecord < collection.total - 1 - collection.offset) {
            nextButtonEnabled = true;
        }
        else if (collection.total === -1) {
            nextButtonEnabled = true;
        }
        else if (collection.total === -2 && indexOfRecord < collection.length - 1 - collection.offset) {
            nextButtonEnabled = true;
        }

        if (previousButtonEnabled) {
            this.enableButton('previous');
        } else {
            this.disableButton('previous');
        }

        if (nextButtonEnabled) {
            this.enableButton('next');
        } else {
            this.disableButton('next');
        }
		logger.debug('<<< Exiting controlNavigationButtons()');
    }

    switchToModelByIndex(indexOfRecord) {
		logger.debug(`>>> Entering switchToModelByIndex(indexOfRecord=${indexOfRecord})`);
        if (!this.model.collection) {
            return;
        }

        const previousModel = this.model;
        const previousCollection = this.model.collection;

        this.sourceModel = this.model.collection.at(indexOfRecord);

        if (!this.sourceModel) {
            throw new Error("Model is not found in collection by index.");
        }

        this.indexOfRecord = indexOfRecord;

		logger.debug(`switchToModelByIndex(indexOfRecord=${indexOfRecord}): indexOfRecord → ${indexOfRecord}`);
		logger.debug(`switchToModelByIndex(indexOfRecord=${indexOfRecord}): this.indexOfRecord → ${this.indexOfRecord}`);
        this.id = this.sourceModel.id;
        this.scope = this.sourceModel.entityType;

		logger.debug(`switchToModelByIndex(indexOfRecord=${indexOfRecord}): this.id → ${this.id}`);
        this.cloneSourceModel();

		logger.debug(`switchToModelByIndex(indexOfRecord=${indexOfRecord}): this.scope → ${this.scope}`);
        this.stopListening(previousModel, 'change');
        this.stopListening(previousModel, 'sync');

        if (previousCollection) {
            this.stopListening(previousCollection, 'update-source');
        }

        this.listenTo(this.model, 'change', () => {
            this.sourceModel.set(this.model.getClonedAttributes());
        });

        this.listenTo(this.model, 'sync', () => {
            this.controlRecordButtonsVisibility();

            this.trigger('model-sync');
        });

        this.createRecordView(() => {
            this.reRender()
                .then(() => {
                    this.model.fetch();
                })
        });

		logger.info(`switchToModelByIndex(indexOfRecord=${indexOfRecord}): API call took ${Date.now() - _start_switchToModelByIndex} ms`);
        this.controlNavigationButtons();
        this.trigger('switch-model', this.model, previousModel);
		logger.debug(`<<< Exiting switchToModelByIndex(indexOfRecord=${indexOfRecord})`);
    }

    actionPrevious() {
		logger.debug('>>> Entering actionPrevious()');
        if (!this.model.collection) {
            return;
        }

		const _start_actionPrevious = Date.now();
        const collection = this.model.collection;

        if (this.indexOfRecord <= 0 && !collection.offset) {
            return;
        }

        if (
            this.indexOfRecord === 0 &&
            collection.offset > 0 &&
            collection.maxSize
        ) {
            collection.offset = Math.max(0, collection.offset - collection.maxSize);

            collection.fetch()
                .then(() => {
                    // Restore as it can be removed by fetch.
                    this.model.collection = collection;

                    const indexOfRecord = collection.length - 1;

                    if (indexOfRecord < 0) {
                        return;
                    }

                    this.switchToModelByIndex(indexOfRecord);
                });

			logger.info(`actionPrevious(): API call took ${Date.now() - _start_actionPrevious} ms`);
            return;
        }

        const indexOfRecord = this.indexOfRecord - 1;

        this.switchToModelByIndex(indexOfRecord);
		logger.debug('<<< Exiting actionPrevious()');
    }

    actionNext() {
		logger.debug('>>> Entering actionNext()');
        if (!this.model.collection) {
            return;
        }

		const _start_actionNext = Date.now();
        const collection = this.model.collection;

        if (
            !(this.indexOfRecord < collection.total - 1 - collection.offset) &&
            this.model.collection.total >= 0
        ) {
            return;
        }

        if (
            collection.total === -2 &&
            this.indexOfRecord >= collection.length - 1 - collection.offset
        ) {
            return;
        }

        const indexOfRecord = this.indexOfRecord + 1;

        if (indexOfRecord <= collection.length - 1 - collection.offset) {
            this.switchToModelByIndex(indexOfRecord);

			logger.info(`actionNext(): API call took ${Date.now() - _start_actionNext} ms`);
            return;
        }

        collection
            .fetch({
                more: true,
                remove: false,
            })
            .then(() => {
                this.switchToModelByIndex(indexOfRecord);
            });
			logger.debug('<<< Exiting actionNext()');
    }

    /**
     * @return {Promise<import('views/modals/edit').default>}
     */
    async actionEdit() {
		logger.debug('>>> Entering actionEdit()');
        if (this.options.quickEditDisabled) {
            const options = {
                id: this.id,
                model: this.model,
                returnUrl: this.getRouter().getCurrentUrl(),
            };

            if (this.options.rootUrl) {
                options.rootUrl = this.options.rootUrl;
				logger.debug(`actionEdit(): options.rootUrl → ${options.rootUrl}`);
            }

            this.getRouter().navigate(`#${this.scope}/edit/${this.id}`, {trigger: false});
            this.getRouter().dispatch(this.scope, 'edit', options);

            return Promise.reject();
        }

        const helper = new RecordModal();
		logger.debug(`actionEdit(): helper → ${helper}`);

        // noinspection UnnecessaryLocalVariableJS
        const modalView = await helper.showEdit(this, {
            entityType: this.entityType,
            id: this.id,
            fullFormDisabled: this.fullFormDisabled,
            collapseDisabled: true,
            beforeSave: (model, o) => {
                this.trigger('before:save', model, o);
            },
            afterSave: (model, o) => {
                this.model.set(model.getClonedAttributes());

                this.trigger('after:save', model, o);

                this.controlRecordButtonsVisibility();

                this.trigger('model-sync');

                // Triggers stream panel update.
                this.model.trigger('sync', this.model, null, {});
            },
            beforeRender: view => {
                this.listenToOnce(view, 'remove', () => this.dialog.show());
                this.listenToOnce(view, 'leave', () => this.remove());
            },
        });

        // Not to be hidden as it interferes with the collapsible modal.
        //this.dialog.hide();

		logger.debug('<<< Exiting actionEdit()');
        return modalView;
    }

    // noinspection JSUnusedGlobalSymbols
    actionRemove() {
		logger.debug('>>> Entering actionRemove()');
        const model = this.getRecordView().model;

		logger.debug(`actionRemove(): model → ${model}`);
        this.confirm(this.translate('removeRecordConfirmation', 'messages'), () => {
            const $buttons = $(this.dialog.getElement()).find('.modal-footer button');

            $buttons.addClass('disabled').attr('disabled', 'disabled');

            this.trigger('before:delete', model);

            model.destroy()
                .then(() => {
                    this.trigger('after:delete', model);
                    this.trigger('after:destroy', model); // For bc.

                    this.dialog.close();

                    Espo.Ui.success(this.translate('Removed'));
                })
                .catch(() => {
                    $buttons.removeClass('disabled').removeAttr('disabled');
                });
        });
    }

    // noinspection JSUnusedGlobalSymbols
    actionFullForm() {
		logger.debug('>>> Entering actionFullForm()');
        let url;
        const router = this.getRouter();
		const _start_actionFullForm = Date.now();
		logger.debug(`actionFullForm(): router → ${router}`);

        const scope = this.getScope();
		logger.debug(`actionFullForm(): scope → ${scope}`);

        url = '#' + scope + '/view/' + this.id;

		logger.info(`actionFullForm(): url → ${url}`);
		logger.debug(`actionFullForm(): url → ${url}`);
		logger.info(`actionFullForm(): API call took ${Date.now() - _start_actionFullForm} ms`);
        let attributes = this.getRecordView().fetch();
        const model = this.getRecordView().model;

		logger.debug(`actionFullForm(): model → ${model}`);
        attributes = _.extend(attributes, model.getClonedAttributes());
		logger.debug(`actionFullForm(): attributes → ${attributes}`);

        const options = {
            attributes: attributes,
            returnUrl: Backbone.history.fragment,
            model: this.sourceModel || this.model,
            id: this.id,
        };

        if (this.options.rootUrl) {
            options.rootUrl = this.options.rootUrl;
			logger.debug(`actionFullForm(): options.rootUrl → ${options.rootUrl}`);
        }

        setTimeout(() => {
            router.dispatch(scope, 'view', options);
            router.navigate(url, {trigger: false});
        }, 10);

        this.trigger('leave');
        this.dialog.close();
		logger.debug('<<< Exiting actionFullForm()');
    }

    // noinspection JSUnusedGlobalSymbols
    actionDuplicate() {
		logger.debug('>>> Entering actionDuplicate()');
        Espo.Ui.notifyWait();

        Espo.Ajax
            .postRequest(this.scope + '/action/getDuplicateAttributes', {id: this.model.id})
            .then(attributes => {
                Espo.Ui.notify(false);

                const url = '#' + this.scope + '/create';

                this.getRouter().dispatch(this.scope, 'create', {
                    attributes: attributes,
                    returnUrl: this.getRouter().getCurrentUrl(),
                    options: {
                        duplicateSourceId: this.model.id,
                        returnAfterCreate: true,
                    },
                });

				logger.debug(`actionDuplicate(): url → ${url}`);
                this.getRouter().navigate(url, {trigger: false});
            });
			logger.debug('<<< Exiting actionDuplicate()');
    }

    /**
     * @protected
     * @param {KeyboardEvent} e
     */
    handleShortcutKeyControlArrowLeft(e) {
		logger.debug(`>>> Entering handleShortcutKeyControlArrowLeft(e=${e})`);
        if (!this.model.collection) {
            return;
        }

        if (this.buttonList.findIndex(item => item.name === 'previous' && !item.disabled) === -1) {
            return;
        }

        if (Utils.isKeyEventInTextInput(e)) {
            return;
        }

        e.preventDefault();
        e.stopPropagation();

        this.actionPrevious();
		logger.debug(`<<< Exiting handleShortcutKeyControlArrowLeft(e=${e})`);
    }

    /**
     * @protected
     * @param {KeyboardEvent} e
     */
    handleShortcutKeyControlArrowRight(e) {
		logger.debug(`>>> Entering handleShortcutKeyControlArrowRight(e=${e})`);
        if (!this.model.collection) {
            return;
        }

        if (this.buttonList.findIndex(item => item.name === 'next' && !item.disabled) === -1) {
            return;
        }

        if (Utils.isKeyEventInTextInput(e)) {
            return;
        }

        e.preventDefault();
        e.stopPropagation();

        this.actionNext();
		logger.debug(`<<< Exiting handleShortcutKeyControlArrowRight(e=${e})`);
    }
}

export default DetailModalView;
