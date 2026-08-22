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

import ListView from 'views/list';
import Utils from 'utils';
const logger = console;

class EmailListView extends ListView {

    createButton = false
    template = 'email/list'
    folderId = null
    folderScope = 'EmailFolder'
    selectedFolderId = null
    defaultFolderId = 'inbox'
    keepCurrentRootUrl = true
    stickableTop = null

    /** @const */
    FOLDER_ALL = 'all'
    /** @const */
    FOLDER_INBOX = 'inbox'
    /** @const */
    FOLDER_IMPORTANT = 'important'
    /** @const */
    FOLDER_SENT = 'sent'
    /** @const */
    FOLDER_DRAFTS = 'drafts'
    /** @const */
    FOLDER_TRASH = 'trash'
    /** @const */
    FOLDER_ARCHIVE = 'archive'

    noDropFolderIdList = [
        'sent',
        'drafts',
    ]

    /**
     * @inheritDoc
     */
    async createListRecordView(fetch) {
		logger.debug(`>>> Entering createListRecordView(fetch=${fetch})`);
        const view = await super.createListRecordView(fetch);

		logger.debug(`createListRecordView(fetch=${fetch}): view → ${view}`);
        // Handles return.
        if (view.isRendered()) {
            this.whenRendered().then(() => this.initDraggable(null));
        }

        this.listenTo(view, 'after:render', () => this.initDraggable(null));
        this.listenTo(view, 'after:show-more', fromIndex_1 => this.initDraggable(fromIndex_1));

		logger.debug(`<<< Exiting createListRecordView(fetch=${fetch})`);
        return view;
    }

    /**
     * @private
     */
    initDroppable() {
		logger.debug('>>> Entering initDroppable()');
        // noinspection JSUnresolvedReference
        this.$el.find('.folders-container .folder-list > .droppable')
            .droppable({
                accept: '.list-row',
                tolerance: 'pointer',
                over: (e) => {
                    if (!this.isDroppable(e)) {
                        return;
                    }

                    const $target = $(e.target);

                    $target.removeClass('success');
                    $target.addClass('active');
                    $target.find('a').css('pointer-events', 'none');
                },
                out: (e) => {
                    if (!this.isDroppable(e)) {
                        return;
                    }

                    const $target = $(e.target);

                    $target.removeClass('active');
                    $target.find('a').css('pointer-events', '');
                },
                drop: (e, ui) => {
                    if (!this.isDroppable(e)) {
                        return;
                    }

                    const $target = $(e.target);
                    const $helper = $(ui.helper);

                    $target.find('a').css('pointer-events', '');

                    const folderId = $target.attr('data-id');
					logger.debug(`initDroppable(): folderId → ${folderId}`);

                    let id = $helper.attr('data-id');
                    id = id === '' ? true : id;
					logger.debug(`initDroppable(): id → ${id}`);

                    this.onDrop(folderId, id);

                    $target.removeClass('active');
                    $target.addClass('success');

                    setTimeout(() => {
                        $target.removeClass('success');
                    }, 1000);
					logger.debug('<<< Exiting initDroppable()');
                },
            });
    }

    /**
     * @private
     * @param {?Number} fromIndex
     */
    initDraggable(fromIndex) {
		logger.debug(`>>> Entering initDraggable(fromIndex=${fromIndex})`);
        fromIndex = fromIndex || 0;

        const isTouchDevice = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
		logger.debug(`initDraggable(fromIndex=${fromIndex}): isTouchDevice → ${isTouchDevice}`);

        if (isTouchDevice) {
            return;
        }

        const $container = this.$el.find('.list-container > .list');

        const recordView = this.getEmailRecordView();
		logger.debug(`initDraggable(fromIndex=${fromIndex}): recordView → ${recordView}`);

        this.collection.models.slice(fromIndex).forEach(m => {
            const $row = $container.find(`.list-row[data-id="${m.id}"]`).first();

            // noinspection JSUnresolvedReference,JSUnusedGlobalSymbols
            $row.draggable({
                cancel: 'input,textarea,button,select,option,.dropdown-menu',
                helper: () => {
                    let text = this.translate('Moving to Folder', 'labels', 'Email');

                    if (
                        recordView.isIdChecked(m.id) &&
                        !recordView.isAllResultChecked() &&
                        recordView.getCheckedIds().length > 1
                    ) {
                        text += ' · ' + recordView.getCheckedIds().length;
                    }

                    let draggedId = m.id;

                    if (
                        recordView.isIdChecked(m.id) &&
                        !recordView.isAllResultChecked()
                    ) {
                        draggedId = '';
                    }

                    return $('<div>')
                        .attr('data-id', draggedId)
                        .css('cursor', 'grabbing')
                        .addClass('draggable-helper')
                        .text(text);
                },
                distance: 8,
                containment: this.$el,
                appendTo: 'body',
                cursor: 'grabbing',
                cursorAt: {
                    top: 0,
                    left: 0,
                },
                drag: () => {
                    if (recordView.isAllResultChecked()) {
                        return false;
                    }
                },
                start: (e) => {
                    if (recordView.isAllResultChecked()) {
                        return;
                    }

                    const $target = $(e.target);

                    $target.closest('tr').addClass('active');
                },
                stop: () => {
                    if (!recordView.isIdChecked(m.id)) {
                        $container.find(`.list-row[data-id="${m.id}"]`).first().removeClass('active');
                    }
                },
            });
        });
		logger.debug(`<<< Exiting initDraggable(fromIndex=${fromIndex})`);
    }

    isDroppable(e) {
		logger.debug(`>>> Entering isDroppable(e=${e})`);
        const $target = $(e.target);
        const folderId = $target.attr('data-id');
		logger.debug(`isDroppable(e=${e}): folderId → ${folderId}`);

        if (this.selectedFolderId === this.FOLDER_DRAFTS) {
            return false;
        }

        if (this.selectedFolderId === this.FOLDER_SENT && folderId === this.FOLDER_INBOX) {
            return false;
        }

        if (this.selectedFolderId === this.FOLDER_ALL) {
            if (folderId.indexOf('group:') === 0) {
                return true;
            }

            return false;
        }

        if (folderId === this.FOLDER_ALL) {
            if (this.selectedFolderId.indexOf('group:') === 0) {
                return true;
            }

            return false;
        }

        if (this.selectedFolderId === this.FOLDER_DRAFTS) {
            if (folderId.indexOf('group:') === 0) {
                return true;
            }

            if (folderId === this.FOLDER_TRASH || folderId === this.FOLDER_ARCHIVE) {
                return false;
            }

            return true;
        }

        if (this.selectedFolderId.indexOf('group:') === 0) {
            if (
                [this.FOLDER_ALL, this.FOLDER_ARCHIVE, this.FOLDER_TRASH].includes(folderId) ||
                folderId.startsWith('group:')
            ) {
                return true;
            }

		logger.debug(`<<< Exiting isDroppable(e=${e})`);
            return false;
        }

        return true;
    }

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.addMenuItem('dropdown', false);

        if (this.getAcl().checkScope('EmailAccountScope')) {
            this.addMenuItem('dropdown', {
                name: 'reply',
                label: 'Email Accounts',
                link: '#EmailAccount/list/userId=' + this.getUser().id + '&userName=' +
                    encodeURIComponent(this.getUser().get('name'))
            });
        }

        if (!this.getAcl().checkScope('Import')) {
            this.hideHeaderActionItem('archiveEmail');
        }

        if (this.getUser().isAdmin()) {
            this.addMenuItem('dropdown', {
                link: '#InboundEmail',
                label: 'Inbound Emails'
            });
        }

        this.foldersDisabled = this.foldersDisabled ||
            this.getConfig().get('emailFoldersDisabled') ||
            this.getMetadata().get(['scopes', this.folderScope, 'disabled']) ||
            !this.getAcl().checkScope(this.folderScope);

		logger.debug(`setup(): this.foldersDisabled → ${this.foldersDisabled}`);
        const params = this.options.params || {};

        this.selectedFolderId = params.folder || this.defaultFolderId;

		logger.debug(`setup(): this.selectedFolderId → ${this.selectedFolderId}`);
        if (this.foldersDisabled) {
            this.selectedFolderId = null;
        }

        this.applyFolder();

        this.initEmailShortcuts();

        this.on('remove', () => {
            $(window).off('resize.email-folders');
            $(window).off('scroll.email-folders');
        });
		logger.debug('<<< Exiting setup()');
    }

    data() {
		logger.debug('>>> Entering data()');
        const data = {};
        data.foldersDisabled = this.foldersDisabled;
		logger.debug(`data(): data.foldersDisabled → ${data.foldersDisabled}`);

		logger.debug('<<< Exiting data()');
        return data;
    }

    /** @inheritDoc */
    createSearchView() {
		logger.debug('>>> Entering createSearchView()');
        const promise = super.createSearchView();

		logger.debug(`createSearchView(): promise → ${promise}`);
        promise.then(view => {
            this.listenTo(view, 'update-ui', () => {
                this.stickableTop = null;

				logger.debug(`createSearchView(): this.stickableTop → ${this.stickableTop}`);
                setTimeout(() => {
                    $(window).trigger('scroll')

                    // If search fields are not yet rendered, the value may be wrong.
                    this.stickableTop = null;
                }, 100);
            });
        });

		logger.debug('<<< Exiting createSearchView()');
        return promise;
    }

    initEmailShortcuts() {
		logger.debug('>>> Entering initEmailShortcuts()');
        this.shortcutKeys['Control+Delete'] = e => {
            if (Utils.isKeyEventInTextInput(e)) {
                return;
            }

            if (!this.hasSelectedRecords()) {
                return;
            }

            e.preventDefault();
            e.stopPropagation();

            this.getEmailRecordView().massActionMoveToTrash();
        };

        this.shortcutKeys['Control+Backspace'] = e => {
            if (Utils.isKeyEventInTextInput(e)) {
                return;
            }

            if (!this.hasSelectedRecords()) {
                return;
            }

            e.preventDefault();
            e.stopPropagation();

            this.getEmailRecordView().massActionMoveToArchive();
        };

        this.shortcutKeys['Control+KeyI'] = e => {
            if (!this.hasSelectedRecords()) {
                return;
            }

            e.preventDefault();
            e.stopPropagation();

            this.getEmailRecordView().toggleMassMarkAsImportant();
        };

        this.shortcutKeys['Control+KeyM'] = e => {
            if (!this.hasSelectedRecords()) {
                return;
            }

            e.preventDefault();
            e.stopPropagation();

            this.getEmailRecordView().massActionMoveToFolder();
        };

        this.shortcutKeys['Control+KeyQ'] = e => {
            e.preventDefault();
            e.stopPropagation();

            if (this.hasSelectedRecords()) {
                this.getEmailRecordView().massActionMarkAsRead();

                return;
            }

            this.getEmailRecordView().actionMarkAllAsRead();
        };
		logger.debug('<<< Exiting initEmailShortcuts()');
    }

    /**
     * @private
     * @return {boolean}
     */
    hasSelectedRecords() {
		logger.debug('>>> Entering hasSelectedRecords()');
        const recordView = this.getEmailRecordView();

		logger.debug(`hasSelectedRecords(): recordView → ${recordView}`);
		logger.debug('<<< Exiting hasSelectedRecords()');
        return recordView.getCheckedIds().length > 0 && !recordView.isAllResultChecked();
    }

    /** @inheritDoc */
    setupReuse(params) {
		logger.debug(`>>> Entering setupReuse(params=${params})`);
        super.setupReuse(params);

        this.applyRoutingParams(params);
        this.initDroppable();
        this.initStickableFolders();

        const recordView = /** @type {import('views/email/record/list').default} */this.getRecordView();
		logger.debug(`setupReuse(params=${params}): recordView → ${recordView}`);

        recordView.removeQueuedRecord();
		logger.debug(`<<< Exiting setupReuse(params=${params})`);
    }

    /**
     * @param {Object.<string,*>} [data]
     */
    actionComposeEmail(data) {
		logger.debug(`>>> Entering actionComposeEmail(data=${data})`);
        data = data || {};

        Espo.Ui.notifyWait();

        const viewName = this.getMetadata().get('clientDefs.Email.modalViews.compose') ||
            'views/modals/compose-email';

		logger.debug(`actionComposeEmail(data=${data}): viewName → ${viewName}`);
        const options = {
            attributes: {
                status: 'Draft',
            },
            focusForCreate: data.focusForCreate,
        };

        this.createView('quickCreate', viewName, options, (view) => {
            view.render();
            view.notify(false);

            this.listenToOnce(view, 'after:save', () => {
                this.collection.fetch();
            });
        });
		logger.info(`actionComposeEmail(data=${data}): API call took ${Date.now() - _start_actionComposeEmail} ms`);
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        super.afterRender();

        if (!this.foldersDisabled && !this.hasView('folders')) {
            this.loadFolders();
			logger.debug('<<< Exiting afterRender()');
        }
    }

    /**
     * @private
     * @param {function(import('collection').default)} callback
     */
    getFolderCollection(callback) {
		logger.debug(`>>> Entering getFolderCollection(callback=${callback})`);
        this.getCollectionFactory().create(this.folderScope, (collection) => {
            collection.url = 'EmailFolder/action/listAll';
			logger.debug(`getFolderCollection(callback=${callback}): collection.url → ${collection.url}`);
            collection.maxSize = 200;
			logger.debug(`getFolderCollection(callback=${callback}): collection.maxSize → ${collection.maxSize}`);

            this.listenToOnce(collection, 'sync', () =>{
                callback.call(this, collection);
            });

            collection.fetch();
        });
		const _start_getFolderCollection = Date.now();
    }

    loadFolders() {
		logger.debug('>>> Entering loadFolders()');
        let xhr = null;

        const auxFolderList = [
            this.FOLDER_TRASH,
            this.FOLDER_DRAFTS,
            this.FOLDER_ALL,
            this.FOLDER_INBOX,
            this.FOLDER_IMPORTANT,
            this.FOLDER_SENT,
            this.FOLDER_ARCHIVE,
        ];

        const iconMap = {
            [this.FOLDER_TRASH]: 'far fa-trash-alt',
            [this.FOLDER_SENT]: 'far fa-paper-plane',
            [this.FOLDER_INBOX]: 'fas fa-inbox',
            [this.FOLDER_ARCHIVE]: 'far fa-caret-square-down',
            [this.FOLDER_DRAFTS]: 'far fa-file',
            [this.FOLDER_IMPORTANT]: 'far fa-star',
        }

        this.getFolderCollection(collection => {
            collection.forEach((model, i) => {
                if (this.noDropFolderIdList.indexOf(model.id) === -1) {
                    model.droppable = true;
					logger.debug(`loadFolders(): model.droppable → ${model.droppable}`);
                }

                if (model.id === this.FOLDER_INBOX) {
                    model.groupStart = true;
                } else if (
                    model.id === this.FOLDER_ARCHIVE ||
                    model.id === this.FOLDER_TRASH && !collection.models.find(m => m.id === this.FOLDER_ARCHIVE)
                ) {
                    model.groupStart = true;
                } else if (
                    model.id.indexOf('group:') === 0 &&
                    collection.models.findIndex(m => m.id.indexOf('group:') === 0) === i
                ) {
                    model.groupStart = true;
                }

                model.iconClass = iconMap[model.id];
				logger.debug(`loadFolders(): model.iconClass → ${model.iconClass}`);

                if (model.id.indexOf('group:') === 0) {
                    model.title = this.translate('groupFolder', 'fields', 'Email');
                    model.iconClass = 'far fa-circle';
                } else if (auxFolderList.indexOf(model.id) === -1) {
                    model.title = this.translate('folder', 'fields', 'Email');
                    model.iconClass = 'far fa-folder';
                }
            });

            this.createView('folders', 'views/email-folder/list-side', {
                collection: collection,
                emailCollection: this.collection,
                selector: '.folders-container',
                showEditLink: this.getAcl().check(this.folderScope, 'edit'),
                selectedFolderId: this.selectedFolderId,
            }, view => {
                view.render()
                    .then(() => this.initDroppable())
                    .then(() => this.initStickableFolders());

                this.listenTo(view, 'select', (id) => {
                    this.selectedFolderId = id;
                    this.applyFolder();
					logger.debug(`loadFolders(): this.selectedFolderId → ${this.selectedFolderId}`);

                    if (xhr && xhr.readyState < 4) {
                        xhr.abort();
                    }

                    Espo.Ui.notifyWait();

                    this.collection.offset = 0;

                    xhr = this.collection
                        .fetch()
                        .then(() => Espo.Ui.notify(false));

					const _start_loadFolders = Date.now();
					logger.info(`loadFolders(): API call took ${Date.now() - _start_loadFolders} ms`);
                    if (id !== this.defaultFolderId) {
                        this.getRouter().navigate(`#Email/list/folder=${id}`);
                    } else {
                        this.getRouter().navigate('#Email');
                    }

                    this.updateLastUrl();
                });
            });
        });
    }

    applyFolder() {
		logger.debug('>>> Entering applyFolder()');
        this.rootData.selectedFolderId = this.selectedFolderId;
        this.collection.trigger('select-folder');

        if (!this.selectedFolderId) {
            this.collection.whereFunction = null;

            return;
        }

        this.collection.whereFunction = () => {
            return [
                {
                    type: 'inFolder',
                    attribute: 'folderId',
                    value: this.selectedFolderId,
                }
            ];
        };
		logger.debug('<<< Exiting applyFolder()');
    }

    /**
     * @protected
     * @return {import('views/email-folder/list-side').default}
     */
    getFoldersView() {
		logger.debug('>>> Entering getFoldersView()');
        // noinspection JSValidateTypes
		logger.debug('<<< Exiting getFoldersView()');
        return this.getView('folders')
    }

    applyRoutingParams(params) {
		logger.debug(`>>> Entering applyRoutingParams(params=${params})`);
        let id;

        if ('folder' in params) {
            id = params.folder || 'inbox';
        } else {
			logger.debug(`applyRoutingParams(params=${params}): id → ${id}`);
            return;
        }

        if (!params.isReturnThroughLink && id !== this.selectedFolderId) {
            const foldersView = this.getFoldersView();
			logger.debug(`applyRoutingParams(params=${params}): foldersView → ${foldersView}`);

            if (foldersView) {
                foldersView.actionSelectFolder(id);
                foldersView.reRender();
                $(window).scrollTop(0);
            }
        }
		logger.debug(`<<< Exiting applyRoutingParams(params=${params})`);
    }

    onDrop(folderId, id) {
		logger.debug(`>>> Entering onDrop(folderId=${folderId},id=${id})`);
        const recordView = this.getEmailRecordView();

		logger.debug(`onDrop(folderId=${folderId},id=${id}): recordView → ${recordView}`);
        if (folderId === this.FOLDER_IMPORTANT) {
            setTimeout(() => {
                id === true ?
                    recordView.massActionMarkAsImportant() :
                    recordView.actionMarkAsImportant({id: id});
            }, 10);

            return;
        }

        if (this.selectedFolderId === this.FOLDER_TRASH) {
            if (folderId === this.FOLDER_TRASH) {
                return;
            }

            id === true ?
                recordView.massRetrieveFromTrashMoveToFolder(folderId) :
                recordView.actionRetrieveFromTrashMoveToFolder({id: id, folderId: folderId});

            return;
        }

        if (folderId === this.FOLDER_TRASH) {
            id === true ?
                recordView.massActionMoveToTrash() :
                recordView.actionMoveToTrash({id: id});

            return;
        }

        if (this.selectedFolderId.indexOf('group:') === 0 && folderId === this.FOLDER_ALL) {
            folderId = this.FOLDER_INBOX;
        }

        id === true ?
            recordView.massMoveToFolder(folderId) :
            recordView.actionMoveToFolder({id: id, folderId: folderId});
			logger.debug(`<<< Exiting onDrop(folderId=${folderId},id=${id})`);
    }

    /**
     * @protected
     * @return {module:views/email/record/list}
     */
    getEmailRecordView() {
		logger.debug('>>> Entering getEmailRecordView()');
		logger.debug('<<< Exiting getEmailRecordView()');
        return /** @type {module:views/email/record/list} */this.getRecordView();
    }

    /**
     * @private
     */
    initStickableFolders() {
		logger.debug('>>> Entering initStickableFolders()');
        const $window = $(window);
        const $list = this.$el.find('.list-container');
        const $container = this.$el.find('.folders-container');
        const $left = this.$el.find('.left-container').first();

        const screenWidthXs = this.getThemeManager().getParam('screenWidthXs');
		logger.debug(`initStickableFolders(): screenWidthXs → ${screenWidthXs}`);
        const isSmallScreen = $(window.document).width() < screenWidthXs;
		logger.debug(`initStickableFolders(): isSmallScreen → ${isSmallScreen}`);

        const factor = this.getThemeManager().getFontSizeFactor();
		logger.debug(`initStickableFolders(): factor → ${factor}`);

        const offset = this.getThemeManager().getParam('navbarHeight') * factor +
            (this.getThemeManager().getParam('buttonsContainerHeight') || 47) * factor;
			logger.debug(`initStickableFolders(): offset → ${offset}`);

        const bottomSpaceHeight = parseInt(window.getComputedStyle($('#content').get(0)).paddingBottom, 10);
		logger.debug(`initStickableFolders(): bottomSpaceHeight → ${bottomSpaceHeight}`);

        const getOffsetTop = (/** JQuery */$element) => {
			logger.debug('>>> Entering getOffsetTop()');
            let element = $element.get(0);

            let value = 0;

            while (element) {
                value += !isNaN(element.offsetTop) ? element.offsetTop : 0;

                element = element.offsetParent;
            }

            if (isSmallScreen) {
			logger.debug('<<< Exiting getOffsetTop()');
                return value;
            }

            return value - offset;
        };

        this.stickableTop = getOffsetTop($list);

        const control = () => {
			logger.debug('>>> Entering control()');
            let start = this.stickableTop;

            if (start === null) {
                start = this.stickableTop = getOffsetTop($list);
            }

            const scrollTop = $window.scrollTop();
			logger.debug(`control(): scrollTop → ${scrollTop}`);

            if (scrollTop <= start || isSmallScreen) {
                $container
                    .removeClass('sticked')
                    .width('')
                    .scrollTop(0);

                $container.css({
                    maxHeight: '',
                });

                return;
            }

            if (scrollTop > start) {
                const scroll = $window.scrollTop() - start;
				logger.debug(`control(): scroll → ${scroll}`);

                $container
                    .addClass('sticked')
                    .width($left.outerWidth(true))
                    .scrollTop(scroll);

                const topStickPosition = parseInt(window.getComputedStyle($container.get(0)).top);
				logger.debug(`control(): topStickPosition → ${topStickPosition}`);

                const maxHeight = $window.height() - topStickPosition - bottomSpaceHeight;
				logger.debug(`control(): maxHeight → ${maxHeight}`);

                $container.css({maxHeight: maxHeight});
            }
			logger.debug('<<< Exiting control()');
        };

        $window.on('resize.email-folders', () => control());
        $window.on('scroll.email-folders', () => control());
		logger.debug('<<< Exiting initStickableFolders()');
    }

    /**
     * @protected
     * @param {KeyboardEvent} e
     */
    handleShortcutKeyCtrlSpace(e) {
		logger.debug(`>>> Entering handleShortcutKeyCtrlSpace(e=${e})`);
        if (Utils.isKeyEventInTextInput(e)) {
            return;
        }

        if (!this.getAcl().checkScope(this.scope, 'create')) {
            return;
        }

        e.preventDefault();
        e.stopPropagation();

        this.actionComposeEmail({focusForCreate: true});
		logger.debug(`<<< Exiting handleShortcutKeyCtrlSpace(e=${e})`);
    }
}

export default EmailListView;
