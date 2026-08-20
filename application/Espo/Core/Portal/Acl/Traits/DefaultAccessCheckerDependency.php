<?php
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

namespace Espo\Core\Portal\Acl\Traits;

use Espo\ORM\Entity;
use Espo\Entities\User;
use Espo\Core\Acl\ScopeData;
use Espo\Core\Portal\Acl\DefaultAccessChecker;

trait DefaultAccessCheckerDependency
{
    private DefaultAccessChecker $defaultAccessChecker;

    public function check(User $user, ScopeData $data): bool
    {
		$level = Logger::toMonologLevel($levelCode);
		error_log(sprintf('>>> Entering check($user=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($data) ? $data : gettype($data)));
		error_log(sprintf('<<< Exiting check($user=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($data) ? $data : gettype($data)));
        return $this->defaultAccessChecker->check($user, $data);
    }

    public function checkCreate(User $user, ScopeData $data): bool
    {
		error_log(sprintf('>>> Entering checkCreate($user=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($data) ? $data : gettype($data)));
		error_log(sprintf('<<< Exiting checkCreate($user=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($data) ? $data : gettype($data)));
        return $this->defaultAccessChecker->checkCreate($user, $data);
    }

    public function checkRead(User $user, ScopeData $data): bool
    {
		error_log(sprintf('>>> Entering checkRead($user=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($data) ? $data : gettype($data)));
		error_log(sprintf('<<< Exiting checkRead($user=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($data) ? $data : gettype($data)));
        return $this->defaultAccessChecker->checkRead($user, $data);
    }

    public function checkEdit(User $user, ScopeData $data): bool
    {
		error_log(sprintf('>>> Entering checkEdit($user=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($data) ? $data : gettype($data)));
		error_log(sprintf('<<< Exiting checkEdit($user=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($data) ? $data : gettype($data)));
        return $this->defaultAccessChecker->checkEdit($user, $data);
    }

    public function checkDelete(User $user, ScopeData $data): bool
    {
		error_log(sprintf('>>> Entering checkDelete($user=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($data) ? $data : gettype($data)));
		error_log(sprintf('<<< Exiting checkDelete($user=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($data) ? $data : gettype($data)));
        return $this->defaultAccessChecker->checkDelete($user, $data);
    }

    public function checkStream(User $user, ScopeData $data): bool
    {
		error_log(sprintf('>>> Entering checkStream($user=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($data) ? $data : gettype($data)));
		error_log(sprintf('<<< Exiting checkStream($user=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($data) ? $data : gettype($data)));
        return $this->defaultAccessChecker->checkStream($user, $data);
    }

    public function checkEntityCreate(User $user, Entity $entity, ScopeData $data): bool
    {
		error_log(sprintf('>>> Entering checkEntityCreate($user=%s,$entity=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($entity) ? $entity : gettype($entity), is_scalar($data) ? $data : gettype($data)));
		error_log(sprintf('<<< Exiting checkEntityCreate($user=%s,$entity=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($entity) ? $entity : gettype($entity), is_scalar($data) ? $data : gettype($data)));
        return $this->defaultAccessChecker->checkEntityCreate($user, $entity, $data);
    }

    public function checkEntityRead(User $user, Entity $entity, ScopeData $data): bool
    {
		error_log(sprintf('>>> Entering checkEntityRead($user=%s,$entity=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($entity) ? $entity : gettype($entity), is_scalar($data) ? $data : gettype($data)));
		error_log(sprintf('<<< Exiting checkEntityRead($user=%s,$entity=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($entity) ? $entity : gettype($entity), is_scalar($data) ? $data : gettype($data)));
        return $this->defaultAccessChecker->checkEntityRead($user, $entity, $data);
    }

    public function checkEntityEdit(User $user, Entity $entity, ScopeData $data): bool
    {
		error_log(sprintf('>>> Entering checkEntityEdit($user=%s,$entity=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($entity) ? $entity : gettype($entity), is_scalar($data) ? $data : gettype($data)));
		error_log(sprintf('<<< Exiting checkEntityEdit($user=%s,$entity=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($entity) ? $entity : gettype($entity), is_scalar($data) ? $data : gettype($data)));
        return $this->defaultAccessChecker->checkEntityEdit($user, $entity, $data);
    }

    public function checkEntityDelete(User $user, Entity $entity, ScopeData $data): bool
    {
		error_log(sprintf('>>> Entering checkEntityDelete($user=%s,$entity=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($entity) ? $entity : gettype($entity), is_scalar($data) ? $data : gettype($data)));
		error_log(sprintf('<<< Exiting checkEntityDelete($user=%s,$entity=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($entity) ? $entity : gettype($entity), is_scalar($data) ? $data : gettype($data)));
        return $this->defaultAccessChecker->checkEntityDelete($user, $entity, $data);
    }

    public function checkEntityStream(User $user, Entity $entity, ScopeData $data): bool
    {
		error_log(sprintf('>>> Entering checkEntityStream($user=%s,$entity=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($entity) ? $entity : gettype($entity), is_scalar($data) ? $data : gettype($data)));
		error_log(sprintf('<<< Exiting checkEntityStream($user=%s,$entity=%s,$data=%s)', is_scalar($user) ? $user : gettype($user), is_scalar($entity) ? $entity : gettype($entity), is_scalar($data) ? $data : gettype($data)));
        return $this->defaultAccessChecker->checkEntityStream($user, $entity, $data);
    }
}
