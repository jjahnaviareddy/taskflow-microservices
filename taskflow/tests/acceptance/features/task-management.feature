Feature: Task management
  As a TaskFlow user
  I want to register, log in, and manage my own tasks
  So that my work is tracked and private to me

  Background:
    Given a registered user "alice"

  Scenario: A new user can register and receives a session token
    Then "alice" should have a valid session token

  Scenario: Registering with an email that is already taken is rejected
    When a new registration is attempted for "alice" with the same email
    Then the response status should be 409
    And the response error should mention "already exists"

  Scenario: A registered user can log in with the correct password
    When "alice" logs in with the correct password
    Then the response status should be 200
    And "alice" should have a valid session token

  Scenario: Logging in with the wrong password is rejected
    When "alice" logs in with the wrong password
    Then the response status should be 401

  Scenario: A logged-in user can create a task
    When "alice" creates a task titled "Ship the notification service"
    Then the response status should be 201
    And "alice" should see 1 task titled "Ship the notification service" with status "open"

  Scenario: A task cannot be created without a title
    When "alice" creates a task titled ""
    Then the response status should be 400

  Scenario: A logged-in user can mark their task as completed
    Given "alice" has created a task titled "Write the ATDD suite"
    When "alice" marks that task as completed
    Then the response status should be 200
    And "alice" should see 1 task titled "Write the ATDD suite" with status "completed"

  Scenario: A task cannot be completed twice
    Given "alice" has created a task titled "Write the ATDD suite"
    And "alice" has marked that task as completed
    When "alice" marks that task as completed
    Then the response status should be 409

  Scenario: A logged-in user can delete their task
    Given "alice" has created a task titled "Temporary task"
    When "alice" deletes that task
    Then the response status should be 204
    And "alice" should see 0 tasks

  Scenario: Requests without a session token are rejected
    When an unauthenticated request is made to list tasks
    Then the response status should be 401

  Scenario: A user cannot see or modify another user's tasks
    Given a registered user "bob"
    And "alice" has created a task titled "Alice's private task"
    When "bob" lists their tasks
    Then "bob" should see 0 tasks
